// Synthesis primitives, filters and generated sounds. See issues 082.

import { OnePoleFilter, PinkNoise, SmoothNoise, StateVariableFilter, applyRoom, audioSampleRate, decayMultiplier, fadeEdges, filterBuffer, filterSamples, mixIntoBuffer, monoBuffer, noiseBurst, normalizePeak, sampleCount, sampleSine, scaleBuffer, softClip, stereoBuffer, synthesizePartials, trimSilence } from './synthesis.js'
import { synthesizeDrip, synthesizeRattle } from './percussion.js'
import { overlapLoop } from './crowd.js'
import { highFrequencyDecay } from './parameters.js'

const ambienceOverlapSeconds = 1.2;
function addWind(buffer, random, gain, low, high, amount, pan = 0) {
  const length = buffer.ch[0].length;
  const smoothNoise = new SmoothNoise(random, .16);
  const smoothNoise2 = new SmoothNoise(random, .7);
  const float32Array = new Float32Array((length >> 6) + 2);
  for (let index = 0; index < float32Array.length; index++) {
    float32Array[index] = Math.min(1, Math.max(0, .5 + .42 * smoothNoise.tick(64) + .22 * smoothNoise2.tick(64)));
  }
  buffer.ch.forEach((item, index2) => {
    const pinkNoise = new PinkNoise(random);
    const stateVariableFilter = new StateVariableFilter(low, .7);
    const stateVariableFilter2 = new StateVariableFilter(900, 26);
    const stateVariableFilter3 = new StateVariableFilter(1300, 30);
    const value = index2 * 5;
    for (let index3 = 0; index3 < length; index3++) {
      const value2 = float32Array[Math.min(float32Array.length - 1, (index3 >> 6) + value)];
      if ((index3 & 63) === 0) {
        stateVariableFilter.set(low + (high - low) * value2 * value2, .75);
        stateVariableFilter2.set(520 + 520 * value2, 26);
        stateVariableFilter3.set(790 + 900 * value2, 30);
      }
      const value3 = pinkNoise.tick();
      stateVariableFilter.tick(value3);
      item[index3] += (stateVariableFilter.lp * .8 + stateVariableFilter.bp * .5) * gain * (1 - amount + amount * value2 * 1.6) + (pan ? (stateVariableFilter2.band(value3) + .7 * stateVariableFilter3.band(value3)) * pan * value2 * value2 * 3.2 : 0);
    }
  });
}
function addFilteredNoise(buffer, random, gain, cutoff) {
  buffer.ch.forEach(values => {
    const pinkNoise = new PinkNoise(random);
    const stateVariableFilter = new StateVariableFilter(cutoff, .6);
    const onePoleFilter = new OnePoleFilter(55);
    const smoothNoise = new SmoothNoise(random, .35);
    let result = 1;
    for (let index = 0; index < values.length; index++) {
      if ((index & 63) === 0) {
        result = .8 + .3 * smoothNoise.tick(64);
      }
      const value = stateVariableFilter.tick(pinkNoise.tick());
      values[index] += (value - onePoleFilter.tick(value)) * gain * result;
    }
  });
}
function addAmbientPartials(buffer, random, gain, frequency, harmonics, spread = 0) {
  buffer.ch.forEach((values, index) => {
    const items = harmonics.map(() => random.f());
    for (let index2 = 0; index2 < values.length; index2++) {
      let result = 0;
      for (let index3 = 0; index3 < harmonics.length; index3++) {
        result += harmonics[index3] * sampleSine(items[index3] + (index3 + 1) * frequency * (1 + index * 7e-4) * index2 / audioSampleRate);
      }
      values[index2] += (spread ? softClip(result * (1 + spread)) : result) * gain;
    }
  });
}
function scatterSounds(buffer, random, count, gain, build, width = 1) {
  const ratio = buffer.ch[0].length / audioSampleRate;
  for (let index = 0; index < count; index++) {
    mixIntoBuffer(buffer, build(random), gain * random.range(.35, 1), (index + random.f()) / count * (ratio - .4), random.range(-width, width));
  }
}
const synthesizeChirp = (random, low, high) => {
  const value = random.range(low, high);
  const value2 = random.range(.012, .05);
  const value3 = random.range(.2, .9);
  let result = 0;
  const value4 = monoBuffer(sampleCount(value2 * 6));
  const values = value4.ch[0];
  for (let index = 0; index < values.length; index++) {
    const ratio = index / audioSampleRate;
    result += value * (1 + value3 * Math.min(1, ratio / (value2 * 3))) / audioSampleRate;
    values[index] = sampleSine(result) * Math.exp(-ratio / value2) * Math.min(1, ratio / .0012);
  }
  return value4;
};
const synthesizeBirdCall = (first, second) => {
  const value = monoBuffer(sampleCount(1.8));
  const values = value.ch[0];
  const apply = (value7, value8, value9, value10, value11, value12, value13 = 0) => {
    let result = 0;
    const value14 = sampleCount(value7);
    const value15 = sampleCount(value8);
    for (let index6 = 0; index6 < value15 && value14 + index6 < values.length; index6++) {
      const ratio = index6 / value15;
      const value16 = (ratio < .5 ? value9 + (value10 - value9) * ratio * 2 : value10 + (value11 - value10) * (ratio * 2 - 1)) * (value13 ? 1 + .06 * sampleSine(index6 / audioSampleRate * value13) : 1);
      result += value16 / audioSampleRate;
      values[value14 + index6] += (sampleSine(result) + .08 * sampleSine(result * 2)) * Math.pow(Math.sin(Math.PI * ratio), .8) * value12;
    }
  };
  if (second === 0) {
    for (let index = 0, index2 = 0; index < 2 + first.int(3); index++, index2 += first.range(.13, .24)) {
      const value2 = first.range(3900, 5200);
      apply(index2, first.range(.05, .09), value2 * 1.2, value2, value2 * .82, .8);
    }
  } else if (second === 1) {
    for (let index3 = 0, index4 = 0; index3 < 4 + first.int(3); index3++, index4 += first.range(.14, .26)) {
      const value3 = first.range(2e3, 3300);
      apply(index4, first.range(.09, .18), value3, value3 * first.range(.86, 1.25), value3 * first.range(.9, 1.1), .8, first.f() > .6 ? 34 : 0);
    }
  } else if (second === 2) {
    const value4 = first.range(3e3, 4200);
    const value5 = 9 + first.int(8);
    for (let index5 = 0; index5 < value5; index5++) {
      apply(index5 * .058, .045, value4 * (1.25 - index5 * .012), value4 * (1 - index5 * .01), value4 * .9, .5 + .4 * index5 / value5);
    }
  } else {
    const value6 = first.range(1500, 1900);
    apply(0, .34, value6, value6 * 1.02, value6, .7, 22);
    apply(.4, .5, value6 * 1.33, value6 * 1.3, value6 * 1.26, .8, 24);
  }
  return normalizePeak(trimSilence(value, -50));
};
const synthesizeCricket = random => {
  const value = random.range(4300, 4900);
  const value2 = monoBuffer(sampleCount(.09));
  const values = value2.ch[0];
  for (let index = 0; index < 3; index++) {
    for (let index2 = 0; index2 < 700; index2++) {
      const value3 = sampleCount(index * .027) + index2;
      if (value3 < values.length) {
        values[value3] += sampleSine(index2 * value / audioSampleRate) * Math.sin(Math.PI * index2 / 700);
      }
    }
  }
  return value2;
};
function synthesizeCrackle(value, value2, value3, value4, value5, value6) {
  const value7 = monoBuffer(sampleCount(value5));
  const values = value7.ch[0];
  for (let index = 0; index < values.length; index++) {
    const ratio = index / values.length;
    values[index] = value2.bi() * (.22 + (value2.f() > .996 ? 2.2 : 0)) * Math.min(1, ratio / .04) * Math.pow(1 - ratio, .8);
  }
  filterSamples(values, "hp", 2600);
  filterSamples(values, "lp", 11e3);
  filterSamples(values, "peak", 5200, .8, 5);
  mixIntoBuffer(value, value7, value3, value4, value6);
}
function blendAmbientLoop(buffer, random) {
  const length = buffer.ch[0].length;
  const value = length / audioSampleRate - ambienceOverlapSeconds;
  buffer.ch.forEach((item, index) => {
    const pinkNoise = new PinkNoise(random);
    const stateVariableFilter = new StateVariableFilter(500, .6);
    const stateVariableFilter2 = new StateVariableFilter(3400, .5);
    const onePoleFilter = new OnePoleFilter(130);
    let result = 0;
    let result2 = 0;
    for (let index2 = 0; index2 < length; index2++) {
      if ((index2 & 63) === 0) {
        const ratio = index2 / audioSampleRate / value;
        result = .16;
        result2 = .05;
        for (const item2 of [.12, .55, 1.12]) {
          const value2 = (ratio - item2 + (index ? .012 : 0)) * 5.4;
          result += (value2 < 0 ? Math.exp(value2 * 2.6) : Math.exp(-value2 * 1.15)) * .8;
          result2 += value2 > -.25 ? Math.exp(-Math.max(0, value2 + .05) * 1.5) * Math.min(1, (value2 + .25) / .3) * .6 : 0;
        }
        stateVariableFilter.set(260 + 900 * Math.min(1, result), .6);
      }
      const value3 = pinkNoise.tick();
      item[index2] += stateVariableFilter.tick(value3) * result * .6 + stateVariableFilter2.band(value3) * result2 * .5 + onePoleFilter.tick(value3) * result * .5;
    }
  });
}
const courtAmbiences = [[(first, second) => addWind(first, second, .16, 300, 900, .5), (first, second) => addFilteredNoise(first, second, .24, 420), (first, second) => addAmbientPartials(first, second, .016, 49, [1, .8, .3, .2, .1]), (first, second) => scatterSounds(first, second, 7, .17, value => synthesizeDrip({
  f: value.range(480, 1100),
  up: 1.2,
  dec: .1,
  space: 1.6
}, value)), (first, second) => scatterSounds(first, second, 5, .05, value => synthesizeBirdCall(value, 0))], [(first, second) => addFilteredNoise(first, second, .42, 300), (first, second) => addAmbientPartials(first, second, .02, 120, [1, .5, .45, .3, .3, .2, .2, .12], .6), (first, second) => {
  const value = stereoBuffer(first.ch[0].length);
  addWind(value, second, .2, 2200, 5200, .6);
  mixIntoBuffer(first, filterBuffer(value, "hp", 1800), .42);
}, (first, second) => scatterSounds(first, second, 6, .1, value => synthesizeDrip({
  f: value.range(700, 1500),
  up: 1,
  dec: .07,
  space: .9
}, value))], [(first, second) => addWind(first, second, .34, 240, 1100, .6, .02), (first, second) => addFilteredNoise(first, second, .4, 230), (first, second) => addAmbientPartials(first, second, .022, 87, [1, .6, .2, .3, .1]), (first, second) => scatterSounds(first, second, 9, .1, value => {
  const value2 = monoBuffer(sampleCount(.6));
  for (let index = 0; index < 7; index++) {
    mixIntoBuffer(value2, noiseBurst(value, .06, .03, 180, 1700, .006), value.range(.3, 1), index * value.range(.05, .075));
  }
  return value2;
})], [(first, second) => addWind(first, second, .16, 280, 900, .5), blendAmbientLoop, (first, second) => scatterSounds(first, second, 4, .07, value => normalizePeak(synthesizePartials(.5, [{
  f: value.range(180, 260),
  a: 1,
  t: .16
}, {
  f: value.range(410, 520),
  a: .6,
  t: .1
}])))], [(first, second) => addWind(first, second, .13, 320, 1200, .6), (first, second) => addFilteredNoise(first, second, .2, 520), (first, second) => scatterSounds(first, second, 9, .085, value => synthesizeBirdCall(value, value.int(3))), (first, second) => addAmbientPartials(first, second, .012, 63, [1, .4, .5, .2]), (first, second) => scatterSounds(first, second, 3, .05, value => {
  const value2 = monoBuffer(sampleCount(.7));
  for (let index = 0; index < 22; index++) {
    mixIntoBuffer(value2, noiseBurst(value, .02, .01, 900, 5200, .002), value.range(.4, 1), index * .03);
  }
  return value2;
})], [(first, second) => addWind(first, second, .42, 150, 620, .75, .014), (first, second) => {
  for (const [item, item2, item3] of [[-.7, .62, .05], [.6, .71, .04], [.1, .55, .022]]) {
    const value = synthesizeCricket(second);
    for (let index = second.f() * item2; index < first.ch[0].length / audioSampleRate - .1; index += item2 * second.range(.96, 1.05)) {
      mixIntoBuffer(first, value, item3 * second.range(.75, 1), index, item);
    }
  }
}, (first, second) => addAmbientPartials(first, second, .01, 120, [1, .3, .5, .2, .3], .8), (first, second) => {
  const value = synthesizeRattle({
    dur: 1,
    rate: 22
  }, second);
  for (let index = 0; index < first.ch[0].length / audioSampleRate - 1; index += 1) {
    mixIntoBuffer(first, value, .045, index, .55);
  }
}], [(first, second) => addWind(first, second, .4, 180, 900, .7, .05), (first, second) => addAmbientPartials(first, second, .028, 41, [.7, 1, .5, .35, .2, .12], .3), (first, second) => scatterSounds(first, second, 80, .055, value => noiseBurst(value, .02, value.range(.002, .009), 900, 7500, 2e-4), .8), (first, second) => {
  const value = stereoBuffer(first.ch[0].length);
  addWind(value, second, .3, 90, 380, .8);
  mixIntoBuffer(first, value, .35);
}], [(first, second) => addFilteredNoise(first, second, .24, 380), (first, second) => scatterSounds(first, second, 46, .055, value => synthesizeChirp(value, 900, 3200)), (first, second) => {
  const value = stereoBuffer(first.ch[0].length);
  addWind(value, second, .16, 3200, 6200, .3);
  mixIntoBuffer(first, filterBuffer(value, "hp", 2400), .3);
}, (first, second) => {
  for (let index = 0; index < 4; index++) {
    synthesizeCrackle(first, second, .085, .4 + index * 2.7 + second.f(), second.range(1.6, 2.6), second.range(-.8, .8));
  }
}, (first, second) => scatterSounds(first, second, 7, .05, value => {
  const value2 = value.range(1900, 3300);
  return synthesizePartials(.22, [{
    f: value2,
    a: 1,
    t: .12
  }, {
    f: value2 * 1.51,
    a: .6,
    t: .09
  }, {
    f: value2 * 2.4,
    a: .3,
    t: .05
  }]);
})], [(first, second) => addFilteredNoise(first, second, .13, 260), (first, second) => scatterSounds(first, second, 210, .075, value => synthesizeChirp(value, 420, 1700), .5), (first, second) => scatterSounds(first, second, 3, .09, value => applyRoom(synthesizeBirdCall(value, 1 + 2 * value.int(2)), {
  t60: 1.8,
  size: 1.7,
  wet: .7,
  tail: 1,
  damp: 4200
})), (first, second) => scatterSounds(first, second, 3, .09, value => applyRoom(synthesizeBirdCall(value, 1 + 2 * value.int(2)), {
  t60: 1.8,
  size: 1.7,
  wet: .7,
  tail: 1,
  damp: 4200
}))], [(first, second) => addWind(first, second, .46, 200, 1500, .72, .045), (first, second) => addAmbientPartials(first, second, .02, 60, [.8, 1, .3, .5, .15, .3], .3), (first, second) => addAmbientPartials(first, second, .004, 232, [1, .6, .2])]];
function* synthesizeAmbience({
  court: value = 0,
  dur: value2 = 12
}, second) {
  const value3 = stereoBuffer(sampleCount(value2 + ambienceOverlapSeconds));
  for (const item of courtAmbiences[value]) {
    item(value3, second);
    yield;
  }
  return normalizePeak(overlapLoop(filterBuffer(value3, "hp", 32), ambienceOverlapSeconds), .8);
}
const impulseFrames = 4032;
const synthesizeImpulse = ({
  t60: value = .8,
  bright: value2 = .5,
  d1: value3 = 11,
  d2: value4 = 17,
  d3: value5 = 24,
  walls: value6 = .6
}, second) => {
  const value7 = monoBuffer(impulseFrames);
  const value8 = value7.ch[0];
  const onePoleFilter = new OnePoleFilter(700);
  const onePoleFilter2 = new OnePoleFilter(3e3);
  const value9 = decayMultiplier(value * 1.1);
  const value10 = decayMultiplier(value);
  const value11 = decayMultiplier(value * highFrequencyDecay(value2));
  let result = 1;
  let result2 = 1;
  let result3 = 1;
  const value12 = sampleCount(.006);
  for (let index = 0; index < impulseFrames; index++) {
    const value13 = second.bi();
    const value14 = onePoleFilter.tick(value13);
    const value15 = onePoleFilter2.tick(value13 - value14);
    const value16 = index < value12 ? 0 : Math.min(1, (index - value12) / sampleCount(.02));
    value8[index] = (value14 * result * 2 + value15 * result2 * 1.3 + (value13 - value14 - value15) * result3 * (.25 + .75 * value2)) * value16 * .055;
    result *= value9;
    result2 *= value10;
    result3 *= value11;
  }
  [value3, value4, value5, value3 + value4, value4 + value5].forEach((item, index3) => {
    const value17 = sampleCount(item / 343 + second.range(0, .0012));
    const values = noiseBurst(second, .004, .0025, 200, 2500 + 7e3 * value2, 2e-4).ch[0];
    const value18 = value6 * .42 * Math.pow(.74, index3);
    for (let index4 = 0; index4 < values.length && value17 + index4 < impulseFrames; index4++) {
      value8[value17 + index4] += values[index4] * value18;
    }
  });
  fadeEdges(filterBuffer(value7, "hp", 130), 0, .034);
  let result4 = 0;
  for (let index2 = 0; index2 < impulseFrames; index2++) {
    result4 += value8[index2] * value8[index2];
  }
  return scaleBuffer(value7, 1 / Math.sqrt(result4));
};

export { addWind, synthesizeAmbience, synthesizeBirdCall, synthesizeChirp, synthesizeCrackle, synthesizeImpulse }
