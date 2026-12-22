// More effect generators and job dispatch. See issues 082.

import { LadderFilter, OnePoleFilter, PulseOscillator, SawOscillator, StateVariableFilter, applyRoom, audioSampleRate, decayMultiplier, detuneRatio, fadeEdges, filterBuffer, filterSamples, mixIntoBuffer, monoBuffer, noiseBurst, normalizePeak, overdrive, sampleCount, sampleSine, sampleWave, softClip, stereoBuffer, synthesizePartials, trimSilence } from './synthesis.js'

const switchPartials = (...partials) => partials.map(([item, item2, item3]) => ({
  f: item,
  a: item2,
  t: item3
}));
const finishSwitch = (buffer, thresholdDb = -56) => normalizePeak(trimSilence(buffer, thresholdDb));
const switchClick = (random, depth, brightness = 1) => {
  const value = Math.pow(.5, depth);
  const value2 = random.range(.96, 1.04);
  const value3 = synthesizePartials(.05 + .1 * depth, [{
    f: 1150 * value * value2 + 90,
    a: .9,
    t: .022 + .03 * depth
  }, {
    f: 1980 * value * value2 + 130,
    a: .6,
    t: .016 + .02 * depth
  }, {
    f: 3320 * value * value2 + 300,
    a: .42 * brightness,
    t: .012 + .012 * depth
  }, {
    f: 5600 * value * value2 + 700,
    a: .3 * brightness,
    t: .008 + .006 * depth
  }]);
  mixIntoBuffer(value3, noiseBurst(random, .012, .004 + .003 * depth, 1600 * value + 500, 14e3, 1e-4), .9 * brightness);
  return normalizePeak(value3);
};
const doubleClick = (random, depth, delay, brightness = 1) => {
  const value = monoBuffer(sampleCount(.2 + .12 * depth + delay));
  mixIntoBuffer(value, switchClick(random, depth * .6, brightness), .34);
  mixIntoBuffer(value, switchClick(random, depth, brightness), 1, delay);
  return value;
};
const bellAccent = (frequency, decay, random) => {
  const value = synthesizePartials(decay * 1.1, [{
    f: frequency,
    a: 1,
    t: decay
  }, {
    f: frequency * 2.76,
    a: .34,
    t: decay * .45
  }, {
    f: frequency * 5.4,
    a: .16,
    t: decay * .2
  }, {
    f: frequency * 1.004,
    a: .5,
    t: decay * .8
  }]);
  const values = value.ch[0];
  const value2 = .0022 * audioSampleRate;
  for (let index = 0; index < values.length; index++) {
    values[index] *= (1 - Math.exp(-index / value2)) * (.86 + .14 * sampleSine(index / audioSampleRate * 13));
  }
  mixIntoBuffer(value, noiseBurst(random, .02, .006, 5e3, 15e3), .06);
  return normalizePeak(value);
};
const electricFlicker = (random, duration, envelope, frequency, decay) => {
  const pulseOscillator = new PulseOscillator(random.f());
  const value = monoBuffer(sampleCount(duration));
  const values = value.ch[0];
  const stateVariableFilter = new StateVariableFilter(2300, 1.3);
  const stateVariableFilter2 = new StateVariableFilter(780, 1.6);
  const onePoleFilter = new OnePoleFilter(420);
  let result = 0;
  for (let index = 0; index < values.length; index++) {
    const ratio = index / audioSampleRate;
    for (; result + 1 < envelope.length && ratio >= envelope[result + 1][0];) {
      result++;
    }
    const matches = result === envelope.length - 1;
    const value2 = onePoleFilter.tick(envelope[result][1] * (matches ? Math.exp(-(ratio - envelope[result][0]) / decay) : 1));
    const value3 = pulseOscillator.tick(frequency / audioSampleRate, .18);
    values[index] = (stateVariableFilter.band(value3) * 1.1 + stateVariableFilter2.band(value3) * .7 + .25 * sampleSine(ratio * frequency / 1)) * value2;
  }
  return normalizePeak(value);
};
const switchThunk = (random, gain) => {
  const value = monoBuffer(sampleCount(.9));
  mixIntoBuffer(value, switchClick(random, .9), .35);
  mixIntoBuffer(value, normalizePeak(synthesizePartials(.5, switchPartials([74, 1, .28], [138, .95, .22], [221, .7, .17], [334, .6, .14], [612, .45, .1], [1130, .34, .07], [2080, .24, .05], [3900, .12, .03]).map(item => ({
    ...item,
    f: item.f * random.range(.98, 1.02)
  })))), 1, .034);
  mixIntoBuffer(value, noiseBurst(random, .05, .012, 700, 12e3, 2e-4), .75, .034);
  mixIntoBuffer(value, noiseBurst(random, .06, .03, 3e3, 14e3, .001), .28 * gain, .03);
  let result = 0;
  const value2 = decayMultiplier(.32);
  let result2 = 1;
  mixIntoBuffer(value, sampleWave(.4, value3 => {
    result += 46 * (1 + 1.3 * Math.exp(-value3 / .016)) / audioSampleRate;
    result2 *= value2;
    return softClip(sampleSine(result) * 1.6) * result2 * Math.min(1, value3 / .002);
  }), .95 * gain, .034);
  overdrive(value, 1.7, .05);
  return normalizePeak(value);
};
const blackoutEnvelope = [[0, .45], [.06, .85], [.12, .2], [.19, .65], [.26, .05], [.33, .3], [.4, 0]];
const returnEnvelope = [[0, .7], [.05, .15], [.11, .85], [.17, .5], [.23, 1]];
const synthesizeLightsOff = ({
  tonic = 55
}, random) => {
  const value = stereoBuffer(sampleCount(3.2));
  mixIntoBuffer(value, switchThunk(random, 1), 1);
  mixIntoBuffer(value, electricFlicker(random, .5, blackoutEnvelope, 120, .02), .3, .02, -.3);
  mixIntoBuffer(value, electricFlicker(random, .5, blackoutEnvelope, 100.5, .02), .26, .024, .35);
  for (const [item, item2] of blackoutEnvelope) {
    if (item2 < .4 && item > 0) {
      mixIntoBuffer(value, switchClick(random, .8), .2, item + .02, random.range(-.6, .6));
    }
  }
  for (const [item3, item4] of [[-.45, 0], [.45, 9]]) {
    const sawOscillator = new SawOscillator(random.f());
    const ladderFilter = new LadderFilter(3e3, .25);
    const value2 = detuneRatio(item4);
    const value3 = sampleWave(2.1, value4 => {
      const ratio = value4 / 2.1;
      const value5 = (tonic + tonic * 7 * Math.exp(-value4 / .42)) * value2;
      ladderFilter.set(240 + 5200 * Math.exp(-value4 / .36), .28);
      return ladderFilter.tick(sawOscillator.tick(value5 / audioSampleRate) * .9 + random.bi() * .16) * Math.pow(1 - ratio, 1.7) * Math.min(1, value4 / .012);
    });
    mixIntoBuffer(value, normalizePeak(value3), .4, .04, item3);
  }
  let result = 0;
  mixIntoBuffer(value, sampleWave(1.7, value4 => {
    result += (31 + 74 * Math.exp(-value4 / .2)) / audioSampleRate;
    return softClip(sampleSine(result) * 1.5) * Math.min(1, value4 / .004) * Math.pow(1 - value4 / 1.7, 1.5);
  }), .85, .036);
  return finishSwitch(applyRoom(value, {
    t60: 1.5,
    size: 1.4,
    wet: .16,
    tail: .6,
    damp: 3800
  }), -54);
};
const synthesizeLightsBack = ({
  tonic = 55
}, random) => {
  const value = stereoBuffer(sampleCount(2.6));
  mixIntoBuffer(value, switchThunk(random, .8), .9);
  mixIntoBuffer(value, electricFlicker(random, 1.3, returnEnvelope, 120, .3), .36, .02, -.35);
  mixIntoBuffer(value, electricFlicker(random, 1.3, returnEnvelope, 100.4, .26), .3, .03, .35);
  for (let index = 0; index < 7; index++) {
    mixIntoBuffer(value, switchClick(random, .7), .24 * random.range(.6, 1), .03 + index * .046 + random.range(0, .02), random.range(-.8, .8));
  }
  const value2 = sampleWave(1.1, value3 => {
    const value4 = tonic * 4 * (1 + 3 * (1 - Math.exp(-value3 / .16)));
    return (sampleSine(value3 * value4) * .5 + sampleSine(value3 * value4 * 1.5) * .3 + sampleSine(value3 * value4 * 2.01) * .25) * Math.min(1, value3 / .05) * Math.exp(-value3 / .28);
  });
  mixIntoBuffer(value, value2, .22, .05);
  for (let index2 = 0; index2 < 6; index2++) {
    mixIntoBuffer(value, bellAccent(tonic * 16 * [1, 1.5, 2, 1.125, 1.5, 3][index2], .5, random), .12, .2 + index2 * .11 + random.range(0, .05), random.range(-.9, .9));
  }
  return finishSwitch(applyRoom(value, {
    t60: 1.2,
    size: 1.2,
    wet: .16,
    tail: .6
  }), -54);
};
const synthesizeHum = ({
  f: frequency = 55,
  dur: duration = 3
}, random) => {
  const value = stereoBuffer(sampleCount(duration));
  const apply = value5 => Math.round(value5 * duration) / duration;
  const items = [[1, .7], [2, 1], [3, .42], [4, .6], [6, .34], [8, .2], [10, .12], [12, .12], [16, .07]];
  for (let index = 0; index < 2; index++) {
    const values = value.ch[index];
    for (const [item, item2] of items) {
      for (const item3 of [-.34, .34]) {
        const value2 = apply(frequency * item + item3 * (index ? 1.4 : 1));
        const value3 = random.f();
        for (let index2 = 0; index2 < values.length; index2++) {
          values[index2] += item2 * .5 * sampleSine(value3 + value2 * index2 / audioSampleRate);
        }
      }
    }
    const value4 = apply(frequency * 2);
    for (let index3 = 0; index3 < values.length; index3++) {
      values[index3] = softClip(values[index3] * .55) * (.86 + .14 * sampleSine(value4 * index3 / audioSampleRate));
    }
  }
  return normalizePeak(value);
};
const synthesizeCharged = ({
  tonic = 55
}, random) => {
  const value = stereoBuffer(sampleCount(1.5));
  mixIntoBuffer(value, doubleClick(random, 1.2, .02), .8);
  const sawOscillator = new SawOscillator();
  const stateVariableFilter = new StateVariableFilter(400, 3);
  mixIntoBuffer(value, sampleWave(1, value2 => {
    stateVariableFilter.set(300 + 3600 * value2 * value2, 3);
    return stateVariableFilter.band(sawOscillator.tick(tonic * 4 / audioSampleRate) + .3 * random.bi()) * Math.min(1, value2 / .3) * Math.pow(1 - value2, .7);
  }), .5, .05);
  for (let index = 0; index < 9; index++) {
    mixIntoBuffer(value, noiseBurst(random, .02, .006, 3500, 15e3, 2e-4), random.range(.15, .5), .5 + random.f() * .4, random.range(-.7, .7));
  }
  mixIntoBuffer(value, bellAccent(tonic * 16, .9, random), .45, .52, -.3);
  mixIntoBuffer(value, bellAccent(tonic * 24, .9, random), .4, .6, .3);
  return finishSwitch(applyRoom(value, {
    t60: 1.1,
    size: 1,
    wet: .18,
    tail: .5
  }));
};
const synthesizeBank = ({
  v: velocity = .5,
  tonic = 55
}, random) => {
  const value = .22 + .3 * velocity;
  let result = 0;
  const value2 = sampleWave(value, value3 => {
    const ratio = value3 / value;
    result += tonic * 8 * Math.pow(2, ratio * (.6 + velocity)) / audioSampleRate;
    return (.5 * sampleSine(result) + .32 * sampleSine(result * 2) + .2 * sampleSine(result * 3.01)) * Math.min(1, value3 / .02) * (1 - ratio) ** .5 * (.7 + .3 * sampleSine(value3 * 38));
  });
  mixIntoBuffer(value2, switchClick(random, .5), .5, value - .03);
  return finishSwitch(applyRoom(value2, {
    t60: .5,
    size: .7,
    wet: .2,
    tail: .3
  }));
};
const synthesizeSpark = ({
  f: frequency = 880,
  v: velocity = .5
}, random) => {
  const value = bellAccent(frequency, .24 + .2 * velocity, random);
  mixIntoBuffer(value, switchClick(random, .2), .3 + .3 * velocity);
  if (velocity > .6) {
    mixIntoBuffer(value, synthesizePartials(.2, [{
      f: frequency * 2.01,
      a: 1,
      t: .12
    }]), .3 * velocity);
  }
  return finishSwitch(applyRoom(value, {
    t60: .5,
    size: .7,
    wet: .24,
    tail: .3
  }));
};
const synthesizePerfect = ({
  f: frequency = 880
}, random) => {
  const value = stereoBuffer(sampleCount(1.2));
  mixIntoBuffer(value, bellAccent(frequency, .8, random), .7, 0, -.12);
  mixIntoBuffer(value, bellAccent(frequency * 1.5, .75, random), .5, .045, .2);
  mixIntoBuffer(value, bellAccent(frequency * 2, .6, random), .32, .09, -.25);
  const stateVariableFilter = new StateVariableFilter(5e3, 1.2);
  mixIntoBuffer(value, sampleWave(.4, value2 => stateVariableFilter.band(random.bi()) * Math.min(1, value2 / .03) * Math.exp(-value2 / .09)), .16);
  mixIntoBuffer(value, switchClick(random, .3), .25);
  return finishSwitch(applyRoom(value, {
    t60: 1.1,
    size: 1,
    wet: .24,
    tail: .5
  }));
};
const synthesizeScratch = ({
  tonic = 55,
  v: velocity = .7
}, random) => {
  const value = sampleCount(.7);
  const float32Array = new Float32Array(value);
  const items = [1, 1.498, 2.003, 2.38].map(() => new SawOscillator(random.f()));
  const stateVariableFilter = new StateVariableFilter(760, 5);
  const stateVariableFilter2 = new StateVariableFilter(1350, 6);
  for (let index = 0; index < value; index++) {
    let result = 0;
    for (let index2 = 0; index2 < 4; index2++) {
      result += items[index2].tick(tonic * 4 * [1, 1.498, 2.003, 2.38][index2] / audioSampleRate);
    }
    result += random.bi() * .7;
    float32Array[index] = (stateVariableFilter.band(result) + .8 * stateVariableFilter2.band(result) + .18 * result) * .5;
  }
  const values = [[0, .05], [.085, .3], [.17, .07], [.215, .2], [.26, .1], [.36, .52], [.52, .6]];
  const value2 = monoBuffer(sampleCount(.62));
  const values2 = value2.ch[0];
  const onePoleFilter = new OnePoleFilter(7e3);
  const onePoleFilter2 = new OnePoleFilter(190);
  let result2 = values[0][1];
  let result3 = 0;
  for (let index3 = 0; index3 < values2.length; index3++) {
    const ratio = index3 / audioSampleRate;
    let result4 = 0;
    for (; result4 + 2 < values.length && ratio >= values[result4 + 1][0];) {
      result4++;
    }
    const [value3, value4] = values[result4];
    const [value5, value6] = values[result4 + 1];
    const minValue = Math.min(1, (ratio - value3) / (value5 - value3));
    const value7 = value4 + (value6 - value4) * (.5 - .5 * Math.cos(Math.PI * minValue));
    const value8 = Math.abs(value7 - result2) * audioSampleRate;
    result2 = value7;
    result3 += (Math.min(1, value8 * .75) - result3) * .02;
    const value9 = value7 * audioSampleRate;
    const minValue2 = Math.min(value - 2, value9 | 0);
    const value10 = float32Array[minValue2] + (float32Array[minValue2 + 1] - float32Array[minValue2]) * (value9 - minValue2) + random.bi() * .09;
    const value11 = onePoleFilter.tick(value10 * result3);
    values2[index3] = value11 - onePoleFilter2.tick(value11);
  }
  overdrive(normalizePeak(value2), 1.9, .05);
  const value12 = stereoBuffer(sampleCount(1.5));
  mixIntoBuffer(value12, value2, .85);
  let result5 = 0;
  mixIntoBuffer(value12, sampleWave(.75, value13 => {
    result5 += (38 + 120 * Math.exp(-value13 / .09)) / audioSampleRate;
    return softClip(sampleSine(result5) * 1.8) * Math.min(1, value13 / .002) * Math.pow(1 - value13 / .75, 1.6);
  }), .75 * (.5 + .5 * velocity), .37);
  mixIntoBuffer(value12, noiseBurst(random, .1, .03, 300, 6e3), .4, .372);
  return finishSwitch(applyRoom(value12, {
    t60: .9,
    size: 1,
    wet: .18,
    tail: .5
  }));
};
const synthesizeTick = ({
  v: velocity = .5
}, random) => {
  const value = doubleClick(random, .75, .007, .8 + .4 * velocity);
  mixIntoBuffer(value, synthesizePartials(.12, [{
    f: 1318,
    a: .7,
    t: .05
  }, {
    f: 2637,
    a: .3 + .3 * velocity,
    t: .03
  }]), .45, .007);
  return finishSwitch(applyRoom(value, {
    t60: .3,
    size: .6,
    wet: .2,
    tail: .2
  }));
};
const synthesizeBuzzer = ({
  dur: duration = .62
}, random) => {
  const pulseOscillator = new PulseOscillator(random.f());
  const pulseOscillator2 = new PulseOscillator(random.f());
  const stateVariableFilter = new StateVariableFilter(1100, 1.1);
  const value = sampleWave(duration, value2 => {
    const value3 = softClip((pulseOscillator.tick(196 / audioSampleRate, .3) + pulseOscillator2.tick(98.6 / audioSampleRate, .5) * .8) * 1.6);
    return (stateVariableFilter.band(value3) + .35 * value3) * Math.min(1, value2 / .006) * Math.min(1, (duration - value2) / .05) * (.9 + .1 * sampleSine(value2 * 98.6));
  });
  filterSamples(value.ch[0], "lp", 5200);
  mixIntoBuffer(value, switchClick(random, 1), .5);
  return finishSwitch(applyRoom(value, {
    t60: .8,
    size: 1,
    wet: .2,
    tail: .5
  }));
};
const synthesizeGamePoint = ({
  tonic = 55
}, random) => {
  const value = stereoBuffer(sampleCount(2.4));
  for (const [item, item2] of [[0, 1], [.3, .8]]) {
    let result = 0;
    mixIntoBuffer(value, sampleWave(.9, value2 => {
      result += tonic * (1 + 1.6 * Math.exp(-value2 / .03)) / audioSampleRate;
      return softClip(sampleSine(result) * 2) * Math.exp(-value2 / .24) * Math.min(1, value2 / .002);
    }), .5 * item2, item);
    mixIntoBuffer(value, switchThunk(random, .6), .6 * item2, item);
  }
  for (const [item3, item4] of [[4, -.4], [6, .4], [7.11, 0]]) {
    const sawOscillator = new SawOscillator(random.f());
    const ladderFilter = new LadderFilter(500, .2);
    mixIntoBuffer(value, sampleWave(1.6, value2 => {
      if ((sampleCount(value2) & 15) === 0) {
        ladderFilter.set(300 + 2600 * Math.exp(-((value2 - .35) ** 2) / .05), .2);
      }
      return ladderFilter.tick(sawOscillator.tick(tonic * item3 / audioSampleRate)) * Math.min(1, value2 / .25) * Math.pow(1 - value2 / 1.6, 1.4);
    }), .62, .3, item4);
  }
  return finishSwitch(applyRoom(value, {
    t60: 1.8,
    size: 1.5,
    wet: .2,
    tail: .9
  }));
};
const synthesizeFinale = ({
  tonic = 55
}, random) => {
  const value = stereoBuffer(sampleCount(3.4));
  const items = [1, 1.125, 1.5, 2, 2.25, 3, 4];
  for (let index = 0; index < 6; index++) {
    const value2 = index * .115;
    const value3 = index % 2 ? .55 : -.55;
    mixIntoBuffer(value, switchThunk(random, .5 + index * .09), .36 + index * .05, value2, value3 * .7);
    mixIntoBuffer(value, bellAccent(tonic * 8 * items[index], .9, random), .3, value2 + .03, value3);
  }
  const value4 = .72;
  mixIntoBuffer(value, switchThunk(random, 1), .9, value4);
  for (const [item, item2] of [[2, 0], [4, -.5], [4.5, .5], [6, -.25], [8, .3]]) {
    const sawOscillator = new SawOscillator(random.f());
    const sawOscillator2 = new SawOscillator(random.f());
    const ladderFilter = new LadderFilter(500, .1);
    mixIntoBuffer(value, sampleWave(2.3, (first, second) => {
      if ((second & 15) === 0) {
        ladderFilter.set(500 + 5200 * Math.exp(-first / .5), .12);
      }
      return ladderFilter.tick(sawOscillator.tick(tonic * item / audioSampleRate) + sawOscillator2.tick(tonic * item * 1.005 / audioSampleRate)) * Math.min(1, first / .01) * Math.exp(-first / .75);
    }), .3, value4 + .03, item2);
  }
  for (let index2 = 0; index2 < 10; index2++) {
    mixIntoBuffer(value, bellAccent(tonic * 16 * items[random.int(5)], .8, random), .12, value4 + .1 + index2 * .09, random.range(-.9, .9));
  }
  return finishSwitch(applyRoom(value, {
    t60: 2,
    size: 1.6,
    wet: .2,
    tail: 1
  }), -52);
};
const d5Hz = 587.33;
const a5Hz = 880;
const d6Hz = 1174.66;
const f6Hz = 1396.9;
const a6Hz = 1760;
const c7Hz = 2093;
const d7Hz = 2349.3;
// Define 14 menu cues under unprefixed names, reusing the lightsBack generator for the title breaker with a default tonic of 36.71 Hz.
const menuSoundRecipes = {
  move: (first, second) => finishSwitch(doubleClick(second, .35, .004, .85)),
  toggle: (first, second) => finishSwitch(doubleClick(second, .8, .016)),
  type: (first, second) => {
    const value = switchClick(second, .25, 1.1);
    mixIntoBuffer(value, synthesizePartials(.03, [{
      f: 3100,
      a: .5,
      t: .012
    }]), .4, .003);
    return finishSwitch(value);
  },
  confirm: (first, second) => {
    const value = monoBuffer(sampleCount(.55));
    mixIntoBuffer(value, doubleClick(second, 1, .012), .9);
    mixIntoBuffer(value, bellAccent(d6Hz, .36, second), .36, .02);
    mixIntoBuffer(value, bellAccent(a6Hz, .3, second), .2, .05);
    return finishSwitch(value);
  },
  back: (first, second) => {
    const value = monoBuffer(sampleCount(.4));
    mixIntoBuffer(value, doubleClick(second, 1.25, .022, .6), .9);
    let result = 0;
    mixIntoBuffer(value, sampleWave(.2, value2 => {
      result += d5Hz * Math.exp(-value2 / .22) / audioSampleRate;
      return sampleSine(result) * Math.exp(-value2 / .05) * Math.min(1, value2 / .004);
    }), .3, .02);
    return finishSwitch(value);
  },
  error: (first, second) => {
    const value = monoBuffer(sampleCount(.36));
    const stateVariableFilter = new StateVariableFilter(900, 1.6);
    const pulseOscillator = new PulseOscillator(second.f());
    mixIntoBuffer(value, switchClick(second, 1.1, .7), .6);
    mixIntoBuffer(value, sampleWave(.24, value2 => {
      const value3 = value2 < .07 || value2 > .115 && value2 < .2 ? 1 : 0;
      stateVariableFilter.set(900, 1.6);
      return stateVariableFilter.band(pulseOscillator.tick(110 / audioSampleRate, .22)) * value3;
    }), 1.1, .01);
    filterBuffer(value, "lp", 4200);
    return finishSwitch(fadeEdges(value, 5e-4, .02));
  },
  pick: (first, second) => {
    const value = monoBuffer(sampleCount(.6));
    mixIntoBuffer(value, doubleClick(second, .7, .01), .55);
    mixIntoBuffer(value, bellAccent(a5Hz, .5, second), .6, .012);
    mixIntoBuffer(value, bellAccent(d6Hz, .45, second), .4, .06);
    mixIntoBuffer(value, electricFlicker(second, .16, [[0, .6], [.03, 0], [.05, 1]], 120, .05), .12, .01);
    return finishSwitch(value);
  },
  lock: (first, second) => {
    const value = switchThunk(second, .55);
    mixIntoBuffer(value, bellAccent(d5Hz, .6, second), .35, .05);
    return finishSwitch(applyRoom(value, {
      t60: .5,
      size: .8,
      wet: .16,
      tail: .3
    }));
  },
  ready: (first, second) => {
    const value = monoBuffer(sampleCount(.8));
    mixIntoBuffer(value, doubleClick(second, .9, .012), .6);
    mixIntoBuffer(value, doubleClick(second, 1.1, .012), .7, .09);
    [a5Hz, d6Hz, f6Hz].forEach((item, index) => mixIntoBuffer(value, bellAccent(item, .55, second), .42, .1 + index * .065));
    return finishSwitch(value);
  },
  start: (first, second) => {
    const value = stereoBuffer(sampleCount(1.9));
    mixIntoBuffer(value, switchThunk(second, 1), 1);
    const sawOscillator = new SawOscillator();
    const ladderFilter = new LadderFilter(300, .3);
    mixIntoBuffer(value, sampleWave(1.1, (first2, second2) => {
      const ratio = first2 / 1.1;
      if ((second2 & 15) === 0) {
        ladderFilter.set(200 + 6500 * ratio * ratio, .35);
      }
      return ladderFilter.tick(sawOscillator.tick(73.42 * Math.pow(2, 2 * ratio) / audioSampleRate) + second.bi() * .12) * Math.min(1, first2 / .05) * Math.pow(1 - ratio, .6);
    }), .42, .06);
    [d6Hz, a6Hz, d7Hz].forEach((item, index) => mixIntoBuffer(value, bellAccent(item, .8, second), .24, .55 + index * .11, (index - 1) * .6));
    return finishSwitch(applyRoom(value, {
      t60: 1.1,
      size: 1.2,
      wet: .2,
      tail: .6
    }));
  },
  breaker: (first, second) => synthesizeLightsBack({
    tonic: 73.42 / 2,
    ...first
  }, second),
  countdown: (first, second) => {
    const value = doubleClick(second, 1.3, .012);
    const value2 = monoBuffer(sampleCount(.5));
    mixIntoBuffer(value2, value, .8);
    mixIntoBuffer(value2, bellAccent(d5Hz, .34, second), .7, .012);
    return finishSwitch(applyRoom(value2, {
      t60: .6,
      size: .8,
      wet: .2,
      tail: .3
    }));
  },
  whoosh: (first, second) => {
    const value = stereoBuffer(sampleCount(.36));
    for (let index = 0; index < 2; index++) {
      const stateVariableFilter = new StateVariableFilter(500, .9);
      const values = value.ch[index];
      const length = values.length;
      for (let index2 = 0; index2 < length; index2++) {
        const value2 = (index2 / length + (index ? .03 : 0)) % 1;
        if ((index2 & 15) === 0) {
          stateVariableFilter.set(380 * Math.pow(9, Math.sin(Math.PI * Math.min(1, value2 * 1.1))), .9);
        }
        values[index2] = stateVariableFilter.band(second.bi()) * Math.pow(Math.sin(Math.PI * (index2 / length)), 1.7);
      }
    }
    return normalizePeak(value);
  },
  unlock: (first, second) => {
    const value = stereoBuffer(sampleCount(2));
    mixIntoBuffer(value, switchThunk(second, .6), .45);
    [d5Hz, a5Hz, d6Hz, f6Hz, a6Hz, c7Hz, d7Hz].forEach((item, index) => mixIntoBuffer(value, bellAccent(item, 1.1, second), .34, .06 + index * .062, index / 6 * 1.4 - .7));
    return finishSwitch(applyRoom(value, {
      t60: 1.5,
      size: 1.3,
      wet: .24,
      tail: .7
    }));
  }
};

export { menuSoundRecipes, synthesizeBank, synthesizeBuzzer, synthesizeCharged, synthesizeFinale, synthesizeGamePoint, synthesizeHum, synthesizeLightsBack, synthesizeLightsOff, synthesizePerfect, synthesizeScratch, synthesizeSpark, synthesizeTick }
