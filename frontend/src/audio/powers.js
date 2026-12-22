// More effect generators and job dispatch. See issues 082.

import { LadderFilter, PinkNoise, SawOscillator, StateVariableFilter, applyRoom, audioSampleRate, fadeEdges, filterBuffer, mixIntoBuffer, monoBuffer, noiseBurst, normalizePeak, overdrive, sampleCount, sampleSine, sampleWave, softClip, stereoBuffer, synthesizePartials, trimSilence } from './synthesis.js'
import { synthesizeCrackle } from './ambience.js'
import { synthesizeCymbal, synthesizeImpact } from './percussion.js'
import { synthesizeShatter } from './impacts.js'

const finishPowerCue = buffer => normalizePeak(trimSilence(buffer, -54));
function mixNoiseSweep(buffer, random, gain, duration, startHz, peakHz, endHz, peakAt, resonance, offset = 0) {
  for (let index = 0; index < buffer.ch.length; index++) {
    const pinkNoise = new PinkNoise(random);
    const stateVariableFilter = new StateVariableFilter(startHz, resonance);
    const values = buffer.ch[index];
    const value = sampleCount(offset);
    const minValue = Math.min(sampleCount(duration), values.length - value);
    for (let index2 = 0; index2 < minValue; index2++) {
      const ratio = index2 / minValue;
      if ((index2 & 31) === 0) {
        stateVariableFilter.set((ratio < peakAt ? startHz * Math.pow(peakHz / startHz, ratio / peakAt) : peakHz * Math.pow(endHz / peakHz, (ratio - peakAt) / (1 - peakAt))) * (index ? 1.07 : .94), resonance);
      }
      stateVariableFilter.tick(pinkNoise.tick() * 2.4);
      values[value + index2] += (stateVariableFilter.bp + .5 * stateVariableFilter.lp) * gain * (ratio < peakAt ? Math.pow(ratio / peakAt, 1.4) : Math.pow(1 - (ratio - peakAt) / (1 - peakAt), 1.6));
    }
  }
}
const powerGlissando = (startHz, endHz, decay, duration, drive) => {
  let result = 0;
  return sampleWave(duration, value => {
    result += (endHz + (startHz - endHz) * Math.exp(-value / decay)) / audioSampleRate;
    return softClip(sampleSine(result) * drive) * Math.min(1, value / .003) * Math.pow(1 - value / duration, 1.6);
  });
};
const synthesizeFireUp = ({
  tonic = 55
}, random) => {
  const value = stereoBuffer(sampleCount(2.6));
  for (const item of [0, .055]) {
    mixIntoBuffer(value, noiseBurst(random, .03, .008, 3200, 15e3, 2e-4), .55, item, random.range(-.3, .3));
  }
  mixIntoBuffer(value, powerGlissando(tonic * 3.2, tonic, .07, 1.1, 1.9), 1, .12);
  mixNoiseSweep(value, random, 1.5, .75, 180, 1700, 320, .22, .8, .11);
  mixNoiseSweep(value, random, .7, 2.2, 260, 620, 210, .2, .7, .2);
  for (const item2 of value.ch) {
    const value2 = random.range(7, 9);
    const value3 = random.range(12, 15);
    for (let index = sampleCount(.4); index < item2.length; index++) {
      const ratio = index / audioSampleRate;
      item2[index] *= .8 + .13 * sampleSine(ratio * value2) + .12 * sampleSine(ratio * value3 + .3);
    }
  }
  synthesizeCrackle(value, random, .24, .24, 2.1, -.35);
  synthesizeCrackle(value, random, .2, .3, 1.9, .4);
  for (let index2 = 0; index2 < 26; index2++) {
    mixIntoBuffer(value, noiseBurst(random, .02, random.range(.002, .007), 900, 9e3, 2e-4), random.range(.1, .42), .3 + 1.9 * Math.pow(random.f(), 1.4), random.range(-.8, .8));
  }
  overdrive(value, 1.4, .04);
  return finishPowerCue(applyRoom(value, {
    t60: 1.1,
    size: 1.2,
    wet: .14,
    tail: .5,
    damp: 4200
  }));
};
const synthesizeAirUp = ({
  tonic = 55
}, random) => {
  const value = stereoBuffer(sampleCount(2.3));
  mixIntoBuffer(value, powerGlissando(tonic * 2.4, tonic, .05, .5, 1.7), .9);
  mixNoiseSweep(value, random, 1.3, 1.5, 320, 5200, 7800, .42, 1.5);
  mixNoiseSweep(value, random, .5, .35, 2600, 9e3, 5e3, .15, .8);
  for (const [item, item2] of [[-.5, .996], [.5, 1.005]]) {
    const sawOscillator = new SawOscillator(random.f());
    const ladderFilter = new LadderFilter(400, .3);
    mixIntoBuffer(value, normalizePeak(sampleWave(1.5, (first, second) => {
      const ratio = first / 1.5;
      if ((second & 15) === 0) {
        ladderFilter.set(260 + 5200 * ratio, .3);
      }
      return ladderFilter.tick(sawOscillator.tick(tonic * 2 * Math.pow(2, 2 * Math.sqrt(ratio)) * item2 / audioSampleRate)) * Math.min(1, first / .03) * Math.pow(1 - ratio, 1.1);
    })), .36, .03, item);
  }
  [4, 6, 8].forEach((item3, index) => mixIntoBuffer(value, synthesizePartials(.9, [{
    f: tonic * 4 * item3,
    a: 1,
    t: .5
  }, {
    f: tonic * 4 * item3 * 2.76,
    a: .2,
    t: .2
  }]), .11, .7 + index * .09, (index - 1) * .6));
  return finishPowerCue(applyRoom(value, {
    t60: 1.6,
    size: 1.6,
    wet: .24,
    tail: .8,
    damp: 6500
  }));
};
const synthesizeIceUp = ({
  tonic = 55
}, random) => {
  const value = stereoBuffer(sampleCount(2.7));
  mixIntoBuffer(value, powerGlissando(tonic * 4, tonic, .03, .7, 1.6), .85);
  mixIntoBuffer(value, noiseBurst(random, .09, .02, 1800, 15e3, 2e-4), .8);
  mixNoiseSweep(value, random, .8, .9, 8200, 3400, 1500, .06, 1.1);
  for (let index = 0; index < 4; index++) {
    const value2 = .03 + index * .16 + random.range(0, .05);
    const value3 = (index % 2 ? 1 : -1) * random.range(.3, .8);
    const value4 = random.range(1900, 3300);
    let result = 0;
    mixIntoBuffer(value, sampleWave(.34, value5 => {
      result += (240 + value4 * Math.exp(-value5 / .035)) / audioSampleRate;
      return sampleSine(result) * Math.exp(-value5 / .075) * Math.min(1, value5 / 6e-4);
    }), .42 / (1 + index * .4), value2, value3);
    for (let index2 = 0; index2 < 9; index2++) {
      mixIntoBuffer(value, noiseBurst(random, .02, random.range(.002, .005), 2400, 14e3, 1e-4), random.range(.12, .4), value2 + .3 * Math.pow(random.f(), 1.5), value3 * random.range(.4, 1.2));
    }
  }
  [8, 9.6, 12, 14.4, 19].forEach((item, index3) => {
    const value5 = tonic * 2 * item;
    mixIntoBuffer(value, synthesizePartials(1.7, [{
      f: value5,
      a: 1,
      t: .9
    }, {
      f: value5 * 1.004,
      a: .8,
      t: .8
    }, {
      f: value5 * 2.71,
      a: .3,
      t: .3
    }]), .15, .1 + index3 * .045, (index3 - 2) * .4);
  });
  return finishPowerCue(applyRoom(value, {
    t60: 2,
    size: 1.7,
    wet: .26,
    tail: 1,
    damp: 8500
  }));
};
const synthesizeQuake = ({
  tonic = 55
}, random) => {
  const value = stereoBuffer(sampleCount(3));
  mixIntoBuffer(value, synthesizeImpact({
    f: tonic * .8,
    dec: 1.6,
    bright: .1
  }, random), 1);
  mixIntoBuffer(value, powerGlissando(tonic * 2.6, tonic * .62, .12, 2, 2.4), 1);
  for (let index = 0; index < 2; index++) {
    const pinkNoise = new PinkNoise(random);
    const stateVariableFilter = new StateVariableFilter(110, 1.1);
    const values = value.ch[index];
    const value2 = random.range(10.5, 12.5);
    for (let index2 = 0; index2 < values.length; index2++) {
      const ratio = index2 / audioSampleRate;
      stateVariableFilter.tick(pinkNoise.tick() * 3);
      values[index2] += softClip((stateVariableFilter.lp + .6 * stateVariableFilter.bp) * 1.8) * (.62 + .38 * sampleSine(ratio * value2)) * Math.min(1, ratio / .04) * Math.pow(Math.max(0, 1 - ratio / 2.5), 1.3) * .95;
    }
  }
  for (let index3 = 0; index3 < 11; index3++) {
    const value3 = .02 + 1.2 * Math.pow(index3 / 11, 1.3) + random.range(0, .05);
    const value4 = random.range(150, 420);
    mixIntoBuffer(value, synthesizePartials(.25, [{
      f: value4,
      a: 1,
      t: .07
    }, {
      f: value4 * 1.62,
      a: .7,
      t: .05
    }, {
      f: value4 * 2.9,
      a: .4,
      t: .03
    }]), random.range(.25, .6) * (1 - index3 / 14), value3, random.range(-.8, .8));
    mixIntoBuffer(value, noiseBurst(random, .12, random.range(.02, .06), 260, 3600, 6e-4), random.range(.3, .65) * (1 - index3 / 14), value3, random.range(-.8, .8));
  }
  for (let index4 = 0; index4 < 60; index4++) {
    mixIntoBuffer(value, noiseBurst(random, .03, random.range(.004, .012), 700, 5200, 3e-4), random.range(.05, .22), .35 + 2.2 * Math.pow(random.f(), 1.5), random.range(-.9, .9));
  }
  overdrive(value, 1.5, .05);
  return finishPowerCue(applyRoom(value, {
    t60: 1.3,
    size: 1.6,
    wet: .14,
    tail: .7,
    damp: 2600
  }));
};
const synthesizeSpent = ({
  tonic = 55,
  ice = 0,
  stop = 0
}, random) => {
  const value = stereoBuffer(sampleCount(ice ? 2.2 : 1.5));
  if (ice) {
    mixIntoBuffer(value, filterBuffer(synthesizeShatter({}, random), "hp", 700), stop ? .8 : .5);
  }
  if (stop) {
    mixIntoBuffer(value, synthesizeImpact({
      f: tonic,
      dec: .8,
      bright: .5
    }, random), .9);
    mixIntoBuffer(value, synthesizeCymbal({
      dec: .9
    }, random), .22);
  }
  if (!ice) {
    mixNoiseSweep(value, random, .8, .9, 3800, 1500, 160, .08, 1);
    const sawOscillator = new SawOscillator(random.f());
    const ladderFilter = new LadderFilter(2400, .3);
    const value2 = monoBuffer(sampleCount(.9));
    mixIntoBuffer(value2, sampleWave(.9, (first, second) => {
      const ratio = first / .9;
      if ((second & 15) === 0) {
        ladderFilter.set(180 + 2600 * Math.pow(1 - ratio, 2), .3);
      }
      return ladderFilter.tick(sawOscillator.tick(tonic * 4 * Math.pow(2, -2 * ratio) / audioSampleRate)) * Math.pow(1 - ratio, 1.2) * Math.min(1, first / .006);
    }));
    mixIntoBuffer(value, normalizePeak(value2), .5);
  }
  return finishPowerCue(applyRoom(fadeEdges(value, .001, .02), {
    t60: .9,
    size: 1.1,
    wet: .16,
    tail: .5
  }));
};
const synthesizeLoaded = ({
  f: frequency = 440
}, random) => {
  const value = monoBuffer(sampleCount(.42));
  const apply = (x, y, z) => {
    mixIntoBuffer(value, synthesizePartials(.06, [{
      f: 1250 * z,
      a: .9,
      t: .02
    }, {
      f: 2150 * z,
      a: .6,
      t: .015
    }, {
      f: 4100 * z,
      a: .35,
      t: .01
    }]), x, y);
    mixIntoBuffer(value, noiseBurst(random, .012, .004, 1500, 13e3, 1e-4), .7 * x, y);
  };
  apply(.4, 0, 1.3);
  apply(.3, .022, 1.15);
  apply(1, .052, .85);
  mixIntoBuffer(value, synthesizePartials(.34, [{
    f: frequency,
    a: 1,
    t: .22
  }, {
    f: frequency * 2,
    a: .3,
    t: .12
  }, {
    f: frequency * 3.01,
    a: .14,
    t: .08
  }]), .3, .054);
  return normalizePeak(trimSilence(applyRoom(value, {
    t60: .4,
    size: .6,
    wet: .14,
    tail: .2
  }), -56));
};

export { synthesizeAirUp, synthesizeFireUp, synthesizeIceUp, synthesizeLoaded, synthesizeQuake, synthesizeSpent }
