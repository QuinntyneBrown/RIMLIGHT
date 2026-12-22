// More effect generators and job dispatch. See issues 082.

import { LadderFilter, OnePoleFilter, PulseOscillator, SawOscillator, SmoothNoise, SoundRandom, StateVariableFilter, ageRecording, applyRoom, audioSampleRate, decayMultiplier, detuneRatio, ensureStereo, fadeEdges, filterBuffer, filterSamples, midiFrequency, mixIntoBuffer, monoBuffer, noiseBurst, normalizeLoudness, normalizePeak, overdrive, quantizeBuffer, sampleCount, sampleSine, sampleWave, softClip, stereoBuffer, stereoChorus, synthesizePartials, trimSilence, wowAndFlutter } from './synthesis.js'
import { synthesizeCowbell } from './percussion.js'

// Follow a quarter-sine attack and exponential decay toward sustain, starting release at the actual note-off level even when the note ends during attack.
const createNoteEnvelope = (attackSeconds, decayTimeConstantSeconds, sustainLevel, releaseSeconds, noteOffSeconds) => {
  const heldLevelAt = value => value < attackSeconds ? Math.sin(Math.PI / 2 * (value / attackSeconds)) : sustainLevel + (1 - sustainLevel) * Math.exp(-(value - attackSeconds) / decayTimeConstantSeconds);
  const levelAtNoteOff = heldLevelAt(noteOffSeconds);
  return value => value < noteOffSeconds ? heldLevelAt(value) : levelAtNoteOff * Math.exp(-4.6 * (value - noteOffSeconds) / releaseSeconds);
};
const pitchContour = (note, glideSeconds, vibratoHz, vibratoDepth, vibratoAt = .22) => {
  const value = note.from === undefined ? 0 : note.from - note.m;
  return value2 => {
    const value3 = value === 0 ? 0 : value2 < glideSeconds ? value * (.5 + .5 * Math.cos(Math.PI * value2 / glideSeconds)) : 0;
    const value4 = vibratoDepth > 0 && value2 > vibratoAt ? Math.min(1, (value2 - vibratoAt) / .3) * vibratoDepth * sampleSine((value2 - vibratoAt) * vibratoHz) : 0;
    if (value3 === 0 && value4 === 0) {
      return 1;
    }
    return Math.pow(2, value3 / 12 + value4 / 1200);
  };
};
function pluckedString(settings, random) {
  const value = sampleCount(settings.len);
  const float32Array = new Float32Array(value);
  const ratio = 2 * Math.PI * settings.f / audioSampleRate;
  const loss = settings.loss;
  const ratio2 = Math.atan2(loss * Math.sin(ratio), 1 - loss * Math.cos(ratio)) / ratio;
  const ratio3 = (1 - loss) / Math.sqrt(1 - 2 * loss * Math.cos(ratio) + loss * loss);
  const minValue = Math.min(.9998, Math.pow(10, -3 / (settings.f * settings.t60)) / ratio3);
  const minValue2 = Math.min(minValue, Math.pow(10, -3 / (settings.f * settings.dampT60)) / ratio3);
  const ratio4 = audioSampleRate / settings.f;
  const value2 = settings.bend ? Math.min(1, settings.bend(0), settings.bend(settings.len * .3), settings.bend(settings.len)) * .94 : .97;
  const value3 = Math.ceil(ratio4 / value2) + 8;
  const float32Array2 = new Float32Array(value3);
  const float32Array3 = new Float32Array(Math.ceil(ratio4) + 1);
  const onePoleFilter = new OnePoleFilter(settings.hard);
  const onePoleFilter2 = new OnePoleFilter(settings.hard * 1.6);
  for (let index = 0; index < 64; index++) {
    onePoleFilter2.tick(onePoleFilter.tick(random.bi()));
  }
  let result = 0;
  for (let index2 = 0; index2 < float32Array3.length; index2++) {
    float32Array3[index2] = onePoleFilter2.tick(onePoleFilter.tick(random.bi() * .8 + (index2 < ratio4 * settings.pick ? .9 : -.35)));
    result += float32Array3[index2];
  }
  result /= float32Array3.length;
  let result2 = 0;
  for (let index3 = 0; index3 < float32Array3.length; index3++) {
    float32Array3[index3] -= result;
    result2 += float32Array3[index3] * float32Array3[index3];
  }
  const ratio5 = .5 / Math.sqrt(result2 / float32Array3.length + 1e-9);
  const maxValue = Math.max(1, Math.round(ratio4 * settings.pick));
  let result3 = 0;
  let result4 = 0;
  let result5 = settings.bend ? settings.bend(0) : 1;
  const maxValue2 = Math.max(1, Math.round(ratio4 * settings.pickup));
  for (let index4 = 0; index4 < value; index4++) {
    if (settings.bend && (index4 & 15) === 0) {
      result5 = settings.bend(index4 / audioSampleRate);
    }
    const maxValue3 = Math.max(3, ratio4 / result5 - ratio2);
    let result6 = result3 - maxValue3;
    if (result6 < 0) {
      result6 += value3;
    }
    const value4 = result6 | 0;
    const value5 = result6 - value4;
    const value6 = float32Array2[value4 === 0 ? value3 - 1 : value4 - 1];
    const value7 = float32Array2[value4];
    const value8 = float32Array2[value4 + 1 >= value3 ? value4 + 1 - value3 : value4 + 1];
    const value9 = float32Array2[value4 + 2 >= value3 ? value4 + 2 - value3 : value4 + 2];
    const value10 = .5 * (value8 - value6);
    const value11 = value6 - 2.5 * value7 + 2 * value8 - .5 * value9;
    result4 = ((((.5 * (value9 - value6) + 1.5 * (value7 - value8)) * value5 + value11) * value5 + value10) * value5 + value7) * (1 - loss) + result4 * loss;
    const value12 = index4 < float32Array3.length ? float32Array3[index4] * ratio5 : 0;
    const value13 = index4 >= maxValue && index4 - maxValue < float32Array3.length ? float32Array3[index4 - maxValue] * ratio5 : 0;
    const value14 = result4 * (index4 / audioSampleRate < settings.damp ? minValue : minValue2) + value12 - value13 * .7;
    float32Array2[result3] = value14;
    result3 = result3 + 1 === value3 ? 0 : result3 + 1;
    float32Array[index4] = value14;
  }
  if (settings.pickup > 0) {
    for (let index5 = value - 1; index5 >= maxValue2; index5--) {
      float32Array[index5] -= float32Array[index5 - maxValue2] * .85;
    }
  }
  return float32Array;
}
const monoSamples = samples => ({
  ch: [samples],
  sr: audioSampleRate
});
const pluckedInstrument = defaults => (x, y, z) => {
  const value = midiFrequency(x.m);
  const t60 = (y.t60s ?? defaults.t60) * Math.pow(.5, (x.m - 52) / 20);
  const value2 = y.ring ?? defaults.ring;
  const len = Math.min(value2 ? t60 * .95 : x.dur + (y.rel ?? .12), y.max ?? 3.2);
  const value3 = x.from !== undefined || (y.vib ?? 0) > 0 || (y.scoop ?? 0) !== 0;
  const callback = pitchContour(x, y.glide ?? .09, y.vibHz ?? 5.2, y.vib ?? 0, y.vibAt ?? .25);
  const value4 = y.scoop ?? 0;
  return monoSamples(pluckedString({
    f: value,
    len,
    t60,
    loss: y.loss ?? defaults.loss,
    pick: y.pick ?? defaults.pick,
    pickup: y.pickup ?? defaults.pickup,
    hard: (y.hard ?? defaults.hard) * (.45 + .65 * x.v),
    damp: value2 ? 99 : x.dur,
    dampT60: y.mute ?? .09,
    bend: value3 ? value5 => callback(value5) * (value4 ? Math.pow(2, value4 * Math.exp(-value5 / .045) / 1200) : 1) : undefined
  }, z));
};
const nylonString = pluckedInstrument({
  t60: 2.6,
  loss: .32,
  pick: .2,
  pickup: 0,
  hard: 3800,
  ring: 0
});
const nylonTone = (note, settings, random) => {
  const value = nylonString(note, settings, random);
  const value2 = value.ch[0];
  filterSamples(value2, "peak", 112, 1.4, 4);
  filterSamples(value2, "peak", 232, 1.6, 3.5);
  filterSamples(value2, "peak", 470, 1.2, 2);
  filterSamples(value2, "peak", 2300, 1, 2.5);
  mixIntoBuffer(value, noiseBurst(random, .03, .018, 900, 5200), .05 * note.v);
  return value;
};
const twangTone = pluckedInstrument({
  t60: 4.5,
  loss: .1,
  pick: .13,
  pickup: .21,
  hard: 7e3,
  ring: 0
});
const zitherString = pluckedInstrument({
  t60: 1.9,
  loss: .13,
  pick: .09,
  pickup: 0,
  hard: 9e3,
  ring: 1
});
const zitherTone = (note, settings, random) => {
  const value = zitherString(note, settings, random);
  const value2 = value.ch[0];
  filterSamples(value2, "peak", 330, 1.3, 3);
  filterSamples(value2, "peak", 780, 1.6, 3);
  filterSamples(value2, "peak", 3200, 1.1, 3);
  mixIntoBuffer(value, noiseBurst(random, .02, .01, 2500, 12e3), .16 * note.v);
  return value;
};
const uprightString = pluckedInstrument({
  t60: 1.5,
  loss: .5,
  pick: .32,
  pickup: 0,
  hard: 900,
  ring: 0
});
const uprightTone = (note, settings, random) => {
  const value = uprightString({
    ...note,
    dur: note.dur
  }, {
    scoop: -26,
    ...settings
  }, random);
  const value2 = midiFrequency(note.m);
  const values = value.ch[0];
  filterSamples(values, "peak", 98, 1.3, 3.5);
  filterSamples(values, "peak", 196, 1.5, 3);
  filterSamples(values, "peak", 640, 1.2, 3);
  let result = 0;
  const noteEnvelope = createNoteEnvelope(.012, .34, .16, .08, note.dur);
  for (let index = 0; index < values.length; index++) {
    const ratio = index / audioSampleRate;
    result += value2 * (1 - .012 * Math.exp(-ratio / .05)) / audioSampleRate;
    values[index] = values[index] * .85 + sampleSine(result) * noteEnvelope(ratio) * .5;
  }
  mixIntoBuffer(value, noiseBurst(random, .09, .05, 60, 260, .003), .55 * note.v);
  mixIntoBuffer(value, noiseBurst(random, .02, .012, 700, 2600), .16 * note.v);
  return value;
};
const pianoTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = 4e-4 * Math.pow(2, (note.m - 60) / 9);
  const value3 = (settings.dec ?? 6) * Math.pow(.5, (note.m - 48) / 16);
  const value4 = settings.rel ?? .12;
  const minValue = Math.min(note.dur + value4, value3, settings.max ?? 4);
  const value5 = settings.sour ?? 3;
  const value6 = (650 + 4200 * note.v * note.v) * (settings.open ?? 1);
  const items = [];
  for (let index = 1; index <= 28; index++) {
    const value7 = index * value * Math.sqrt(1 + value2 * index * index);
    if (value7 > 9500) {
      break;
    }
    const ratio = (Math.abs(Math.sin(Math.PI * index * .121)) + .05) * Math.exp(-value7 / value6) / Math.pow(index, .3);
    const ratio2 = value3 / (1 + .15 * (index - 1));
    items.push({
      f: value7 * detuneRatio(-value5 / 2),
      a: ratio * .7,
      t: ratio2 * .4
    }, {
      f: value7 * detuneRatio(value5 / 2 + random.bi() * .7),
      a: ratio * .42,
      t: ratio2
    });
  }
  const value8 = normalizePeak(synthesizePartials(minValue, items));
  mixIntoBuffer(value8, normalizePeak(noiseBurst(random, .05, .03, 300, 2600, 6e-4)), .16 * note.v);
  mixIntoBuffer(value8, synthesizePartials(.16, [{
    f: 96,
    a: .5,
    t: .12
  }, {
    f: 187,
    a: .4,
    t: .09
  }]), .22 * note.v);
  const values = value8.ch[0];
  const value9 = sampleCount(note.dur);
  for (let index2 = value9; index2 < values.length; index2++) {
    values[index2] *= Math.exp(-4.6 * (index2 - value9) / audioSampleRate / value4);
  }
  filterSamples(values, "peak", 420, .8, 2);
  return value8;
};
const stringTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = settings.rel ?? .2;
  const value3 = settings.voices ?? 6;
  const value4 = settings.vib ?? 15;
  const value5 = settings.trem ?? 0;
  const callback = pitchContour(note, settings.glide ?? .12, 0, 0);
  const value6 = stereoBuffer(sampleCount(note.dur + value2 + .05));
  const [values, ch] = value6.ch;
  for (let index = 0; index < value3; index++) {
    const sawOscillator = new SawOscillator(random.f());
    const value7 = random.range(5, 6.6);
    const value8 = value4 * random.range(.6, 1.3);
    const value9 = value * detuneRatio(random.gauss() * (settings.loose ?? 5));
    const value10 = random.range(0, settings.ragged ?? .04);
    const smoothNoise = new SmoothNoise(random, 3);
    const value11 = random.range(11, 15);
    const ratio = ((value3 > 1 ? index / (value3 - 1) * 1.5 - .75 : 0) + 1) * Math.PI / 4;
    const cosine = Math.cos(ratio);
    const sine = Math.sin(ratio);
    const noteEnvelope = createNoteEnvelope((settings.att ?? .08) * random.range(.8, 1.3), .4, settings.sus ?? .8, value2, Math.max(.02, note.dur - value10));
    let result = 0;
    let result2 = random.f();
    let result3 = 0;
    let result4 = 0;
    for (let index2 = sampleCount(value10), index3 = 0; index2 < values.length; index2++, index3++) {
      if ((index3 & 15) === 0) {
        const ratio2 = index3 / audioSampleRate;
        result2 += value7 * 16 / audioSampleRate;
        result = value9 * callback(ratio2) * Math.pow(2, (value8 * Math.min(1, ratio2 / .4) * sampleSine(result2) + 4 * smoothNoise.tick(16)) / 1200) / audioSampleRate;
        result4 = (noteEnvelope(ratio2 + 16 / audioSampleRate) * (1 - value5 * (.5 + .5 * sampleSine(ratio2 * value11))) - result3) / 16;
      }
      result3 += result4;
      const value12 = sawOscillator.tick(result) * result3;
      values[index2] += value12 * cosine;
      ch[index2] += value12 * sine;
    }
  }
  const value13 = noiseBurst(random, .12, .09, 1800, 7e3, .01);
  mixIntoBuffer(normalizePeak(value6), value13, (settings.bite ?? .12) * note.v);
  filterBuffer(filterBuffer(value6, "hp", Math.min(400, value * .7)), "peak", 480, 1, 3);
  filterBuffer(filterBuffer(value6, "peak", 1250, 1.2, -3), "peak", 2700, 1.1, 4);
  return filterBuffer(value6, "lp", (settings.cut ?? 4800) * (.6 + .5 * note.v), .6);
};
const partialInstrument = (partials, y, z) => (x, y2, z2) => {
  const value = midiFrequency(x.m);
  const value2 = Math.pow(.5, (x.m - 60) / 18) * (y2.dec ?? 1);
  const minValue = Math.min(y2.max ?? 4, partials[0][2] * value2 * 1.02);
  const value3 = .35 + .65 * x.v;
  const items = partials.map(([item2, item3, item4], index3) => ({
    f: value * item2,
    a: item3 * (index3 === 0 ? 1 : value3 * (y2.over ?? 1)),
    t: item4 * (index3 === 0 ? value2 : Math.sqrt(value2))
  }));
  const value4 = synthesizePartials(minValue, items);
  const value5 = y2.detune ?? 0;
  if (value5 > 0) {
    const value6 = synthesizePartials(minValue, items, detuneRatio(value5));
    for (const item of value4.ch) {
      for (let index = 0; index < item.length; index++) {
        item[index] *= .62;
      }
    }
    mixIntoBuffer(value4, value6, .55);
  }
  mixIntoBuffer(value4, noiseBurst(z2, .02, .009, 900, 6e3 * value3 + 1200, 6e-4), y * value3);
  const values = value4.ch[0];
  const value7 = (y2.soft ?? .0015) * audioSampleRate;
  for (let index2 = 0; index2 < Math.min(values.length, value7 * 5); index2++) {
    values[index2] *= 1 - Math.exp(-index2 / value7);
  }
  return value4;
};
const glockTone = partialInstrument([[1, 1, 2.6], [2.76, .35, 1.3], [5.4, .22, .6], [8.93, .12, .25]], .22);
const cowbellTone = (note, settings, random) => synthesizeCowbell({
  dec: .26,
  ...settings,
  f: midiFrequency(note.m)
}, random);
const electricPianoTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = Math.pow(.5, (note.m - 60) / 22);
  const value3 = (settings.dec ?? 4.2) * value2;
  const value4 = settings.rel ?? .22;
  const minValue = Math.min(note.dur + value4, value3, settings.max ?? 5);
  const value5 = (settings.idx ?? 1.1) * (.35 + .9 * note.v) * Math.min(1.3, value2);
  const value6 = (settings.tine ?? .25) * (.4 + .8 * note.v);
  const value7 = value * 14 < 15e3 ? 14 : value * 7 < 15e3 ? 7 : 3;
  const value8 = detuneRatio(settings.det ?? 4);
  const value9 = decayMultiplier(value3);
  let result = random.f() * .1;
  let result2 = result;
  let result3 = 1;
  return sampleWave(minValue, value10 => {
    result += value / audioSampleRate;
    result2 += value * value8 / audioSampleRate;
    result3 *= value9;
    const value11 = value5 * (.35 + .65 * Math.exp(-value10 / .32)) * .32;
    const value12 = sampleSine(result + value11 * sampleSine(result)) * .62 + sampleSine(result2 + value11 * .6 * sampleSine(result2 * 1)) * .38;
    const value13 = sampleSine(result2 + value6 * .22 * Math.exp(-value10 / .09) * sampleSine(result * value7)) - sampleSine(result2);
    const value14 = value10 > note.dur ? Math.exp(-4.6 * (value10 - note.dur) / value4) : 1;
    return (value12 + value13 * 1.1) * result3 * value14 * Math.min(1, value10 / .002);
  });
};
const bellTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = Math.pow(.5, (note.m - 72) / 22);
  const value3 = (settings.dec ?? 2.6) * value2;
  const value4 = settings.ratio ?? 3.51;
  const value5 = (settings.idx ?? 1.6) * (.4 + .7 * note.v);
  let result = 0;
  let result2 = random.f();
  let result3 = 0;
  let result4 = 1;
  const value6 = decayMultiplier(value3);
  const value7 = value * value4 > 16e3 ? 0 : 1;
  return sampleWave(Math.min(settings.max ?? 3.5, value3), value8 => {
    result += value / audioSampleRate;
    result2 += value * value4 / audioSampleRate;
    result3 += value * 2.003 / audioSampleRate;
    result4 *= value6;
    return (sampleSine(result + value7 * value5 * .16 * Math.exp(-value8 / (.22 * value2)) * sampleSine(result2)) + .22 * sampleSine(result3) * Math.exp(-value8 / .3)) * result4 * Math.min(1, value8 / .0015);
  });
};
const organTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = settings.rel ?? .05;
  const items = [[.5, settings.b16 ?? .5], [1.4983, settings.b5 ?? .3], [1, 1], [2, settings.b4 ?? .7], [2.9966, settings.b3 ?? .3], [4, settings.b2 ?? .2], [5.0397, settings.b1 ?? .08]];
  const items2 = items.map(() => random.f());
  const noteEnvelope = createNoteEnvelope(.004, .2, 1, value2, note.dur);
  const value3 = settings.perc ?? .35;
  const value4 = sampleWave(note.dur + value2, value5 => {
    let result = 0;
    for (let index = 0; index < items.length; index++) {
      items2[index] += value * items[index][0] / audioSampleRate;
      result += sampleSine(items2[index]) * items[index][1];
    }
    return (result * .3 + value3 * sampleSine(items2[4] * 1) * Math.exp(-value5 / .09)) * noteEnvelope(value5);
  });
  mixIntoBuffer(value4, noiseBurst(random, .02, .01, 1200, 7e3), .12);
  return value4;
};
const singingFormants = [[480, 830, 2450], [740, 1190, 2550], [330, 680, 2250], [560, 1760, 2560]];
const singingTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = settings.rel ?? .3;
  const value3 = settings.att ?? .08;
  const value4 = settings.voices ?? 5;
  const value5 = stereoBuffer(sampleCount(note.dur + value2));
  const value6 = settings.vib ?? 24;
  const callback = pitchContour(note, settings.glide ?? .1, 0, 0);
  const value7 = settings.scoop ?? -60;
  const noteEnvelope = createNoteEnvelope(value3, 1.2, settings.sus ?? .85, value2, note.dur);
  const items = [new Float32Array(value5.ch[0].length), new Float32Array(value5.ch[0].length)];
  for (let index = 0; index < value4; index++) {
    const sawOscillator = new SawOscillator(random.f());
    const value8 = random.range(4.9, 6);
    const ratio = value * detuneRatio(random.gauss() * (value4 > 1 ? 7 : 2)) / audioSampleRate;
    const value9 = sampleCount(value4 > 1 ? random.range(0, .045) : 0);
    const smoothNoise = new SmoothNoise(random, 4);
    const value10 = value4 === 1 ? .5 : .1 + .8 * (index + .5) / value4;
    const magnitude = Math.sqrt(1 - value10);
    const magnitude2 = Math.sqrt(value10);
    let result = random.f();
    let ratio2 = ratio;
    for (let index2 = value9; index2 < items[0].length; index2++) {
      if ((index2 - value9 & 15) === 0) {
        const ratio3 = (index2 - value9) / audioSampleRate;
        result += value8 * 16 / audioSampleRate;
        ratio2 = ratio * callback(ratio3) * Math.pow(2, (value6 * Math.min(1, ratio3 / .5) * sampleSine(result) + 6 * smoothNoise.tick(16) + value7 * Math.exp(-ratio3 / .05)) / 1200);
      }
      const value11 = sawOscillator.tick(ratio2);
      items[0][index2] += value11 * magnitude;
      items[1][index2] += value11 * magnitude2;
    }
  }
  const singingFormant = singingFormants[settings.vowel ?? 1];
  const singingFormant2 = singingFormants[settings.into ?? settings.vowel ?? 1];
  const value12 = settings.move ?? .4;
  for (let index3 = 0; index3 < 2; index3++) {
    const value13 = (settings.size ?? 1) * (index3 ? 1.03 : .98);
    const float64Array = new Float64Array(5);
    const float64Array2 = new Float64Array(5);
    const float64Array3 = new Float64Array(5);
    const float64Array4 = new Float64Array(5);
    const float64Array5 = new Float64Array(5);
    const onePoleFilter = new OnePoleFilter(settings.tilt ?? 2600);
    const item = items[index3];
    const values = value5.ch[index3];
    for (let index4 = 0; index4 < values.length; index4++) {
      if ((index4 & 63) === 0) {
        const minValue = Math.min(1, index4 / audioSampleRate / value12);
        for (let index5 = 0; index5 < 5; index5++) {
          const value14 = (index5 < 3 ? singingFormant[index5] + (singingFormant2[index5] - singingFormant[index5]) * minValue : index5 === 3 ? 3400 : 4300) * value13;
          const value15 = index5 === 0 ? Math.max(value14, value * 1.05) : value14;
          const value16 = [90, 110, 170, 250, 330][index5];
          float64Array5[index5] = -Math.exp(-2 * Math.PI * value16 / audioSampleRate);
          float64Array4[index5] = 2 * Math.exp(-Math.PI * value16 / audioSampleRate) * Math.cos(2 * Math.PI * value15 / audioSampleRate);
          float64Array3[index5] = 1 - float64Array4[index5] - float64Array5[index5];
        }
      }
      let result2 = onePoleFilter.tick(item[index4]) + random.bi() * (settings.breath ?? .08) * value4 * .4;
      for (let index6 = 0; index6 < 5; index6++) {
        const value17 = float64Array3[index6] * result2 + float64Array4[index6] * float64Array[index6] + float64Array5[index6] * float64Array2[index6];
        float64Array2[index6] = float64Array[index6];
        float64Array[index6] = value17;
        result2 = value17;
      }
      values[index4] = result2 * noteEnvelope(index4 / audioSampleRate);
    }
  }
  return filterBuffer(filterBuffer(value5, "hp", Math.min(300, value * .6)), "peak", 2800, .8, settings.edge ?? 5);
};
const brassTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = settings.rel ?? .16;
  const value3 = settings.att ?? .035;
  const length = settings.voices ?? 3;
  const value4 = settings.det ?? 8;
  const value5 = stereoBuffer(sampleCount(note.dur + value2));
  const noteEnvelope = createNoteEnvelope(value3, .5, settings.sus ?? .8, value2, note.dur);
  const callback = pitchContour(note, settings.glide ?? .07, 5.1, settings.vib ?? 8, .35);
  const value6 = settings.cut ?? 420;
  const value7 = (settings.env ?? 3200) * (.35 + .75 * note.v);
  const value8 = settings.fall ?? 0;
  for (let index = 0; index < 2; index++) {
    const items = Array.from({
      length
    }, () => new SawOscillator(random.f()));
    const items2 = items.map((item, index4) => detuneRatio((index4 / Math.max(1, length - 1) * 2 - 1) * value4 + (index ? 2.2 : -2.2)) * value);
    const ladderFilter = new LadderFilter(value6, settings.res ?? .12);
    const values = value5.ch[index];
    let result = 1;
    for (let index2 = 0; index2 < values.length; index2++) {
      const ratio = index2 / audioSampleRate;
      if ((index2 & 15) === 0) {
        const value9 = ratio < value3 * 1.6 ? ratio / (value3 * 1.6) : .42 + .58 * Math.exp(-(ratio - value3 * 1.6) / (settings.fdec ?? .28));
        ladderFilter.set(value6 + Math.min(value, 700) * .8 + value7 * value9 * (ratio > note.dur ? Math.exp(-(ratio - note.dur) / .06) : 1), settings.res ?? .12);
        result = callback(ratio) * (1 - .012 * Math.exp(-ratio / .028));
        if (value8 && ratio > note.dur) {
          result *= Math.pow(2, -value8 * Math.pow((ratio - note.dur) / value2, 1.4) / 12);
        }
      }
      let result2 = 0;
      for (let index3 = 0; index3 < length; index3++) {
        result2 += items[index3].tick(items2[index3] * result / audioSampleRate);
      }
      values[index2] = ladderFilter.tick(result2 / length * 1.5) * noteEnvelope(ratio);
    }
  }
  return value5;
};
const leadTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = settings.rel ?? .12;
  const noteEnvelope = createNoteEnvelope(settings.att ?? .006, .4, settings.sus ?? .75, value2, note.dur);
  const callback = pitchContour(note, settings.glide ?? .06, settings.vibHz ?? 5.4, settings.vib ?? 16, settings.vibAt ?? .2);
  const sawOscillator = new SawOscillator(random.f());
  const sawOscillator2 = new SawOscillator(random.f());
  const pulseOscillator = new PulseOscillator(random.f());
  const ladderFilter = new LadderFilter(1e3, settings.res ?? .25);
  const value3 = settings.square ?? .5;
  const value4 = detuneRatio(settings.det ?? 9);
  const value5 = settings.cut ?? 1600;
  const value6 = settings.env ?? 1800;
  let result = 1;
  return sampleWave(note.dur + value2, (first, second) => {
    if ((second & 15) === 0) {
      result = callback(first);
      ladderFilter.set((value5 + value6 * note.v * Math.exp(-first / (settings.fdec ?? .16))) * (.7 + .3 * Math.min(1, value / 440)), settings.res ?? .25);
    }
    const ratio = value * result / audioSampleRate;
    return ladderFilter.tick((sawOscillator.tick(ratio) * .55 + sawOscillator2.tick(ratio * value4) * .45) * (1 - value3) + pulseOscillator.tick(ratio, settings.width ?? .42) * value3 * .8) * noteEnvelope(first);
  });
};
const fluteTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = settings.rel ?? .1;
  const value3 = settings.over ?? .35;
  const value4 = settings.breath ?? .5;
  const value5 = settings.flutter ?? 0;
  const value6 = settings.scoop ?? -70;
  const noteEnvelope = createNoteEnvelope(settings.att ?? .035, .5, .8, value2, note.dur);
  const callback = pitchContour(note, settings.glide ?? .07, 0, 0);
  const stateVariableFilter = new StateVariableFilter(value, 6);
  const stateVariableFilter2 = new StateVariableFilter(value * 2, 5);
  const stateVariableFilter3 = new StateVariableFilter(3400, .8);
  const smoothNoise = new SmoothNoise(random, 5);
  let result = random.f();
  let result2 = 1;
  let result3 = 0;
  return sampleWave(note.dur + value2, (first, second) => {
    if ((second & 15) === 0) {
      result3 = Math.min(1, Math.max(0, first - .16) / .3) * sampleSine(first * (settings.vibHz ?? 5.1));
      result2 = callback(first) * Math.pow(2, ((settings.vib ?? 16) * result3 + 5 * smoothNoise.tick(16) + value6 * Math.exp(-first / .03)) / 1200);
      stateVariableFilter.set(value * result2, 6);
      stateVariableFilter2.set(value * result2 * 2, 5);
    }
    result += value * result2 / audioSampleRate;
    const value7 = random.bi();
    const value8 = 1 + 5 * Math.exp(-first / .022);
    const value9 = 1 + .25 * result3;
    const value10 = sampleSine(result) + (.18 + .5 * value3 * note.v) * sampleSine(result * 2 + .1) + (.07 + .3 * value3 * note.v) * sampleSine(result * 3) + .12 * value3 * sampleSine(result * 4);
    const value11 = (stateVariableFilter.band(value7) * .8 + stateVariableFilter2.band(value7) * .55 + stateVariableFilter3.band(value7) * .2) * value4 * value8;
    return (softClip(value10 * .8) * (1 - .35 * Math.exp(-first / .03)) + value11) * value9 * (value5 ? 1 - value5 * (.5 + .5 * sampleSine(first * 25)) : 1) * noteEnvelope(first);
  });
};
const orchestraTone = (note, settings, random) => {
  const value = brassTone(note, {
    att: .006,
    env: 4600,
    fdec: .14,
    sus: .45,
    voices: 3,
    det: 16,
    vib: 0,
    rel: .16,
    ...settings
  }, random);
  const value2 = mixIntoBuffer(stereoBuffer(Math.max(value.ch[0].length, sampleCount(note.dur + .25))), normalizePeak(value));
  mixIntoBuffer(value2, normalizePeak(stringTone({
    ...note,
    m: note.m + 12
  }, {
    att: .012,
    ragged: .012,
    sus: .6,
    bite: .5,
    voices: 4,
    cut: 7e3
  }, random)), .6);
  mixIntoBuffer(value2, normalizePeak(noiseBurst(random, .12, .08, 200, 6500, 5e-4)), .4);
  return value2;
};
const bassTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = settings.rel ?? .06;
  const noteEnvelope = createNoteEnvelope(.004, settings.dec ?? .6, settings.sus ?? .6, value2, note.dur);
  const callback = pitchContour(note, settings.glide ?? .06, 0, 0);
  const sawOscillator = new SawOscillator(random.f());
  const pulseOscillator = new PulseOscillator(random.f());
  const ladderFilter = new LadderFilter(300, .3);
  const value3 = settings.cut ?? 260;
  const value4 = settings.env ?? 1300;
  let result = 0;
  let result2 = 1;
  return sampleWave(note.dur + value2, (first, second) => {
    if ((second & 15) === 0) {
      result2 = callback(first);
      ladderFilter.set(value3 + value4 * (.3 + .8 * note.v) * Math.exp(-first / (settings.fdec ?? .12)), settings.res ?? .35);
    }
    const ratio = value * result2 / audioSampleRate;
    result += ratio;
    return (ladderFilter.tick((sawOscillator.tick(ratio) * .6 + pulseOscillator.tick(ratio * 1.004, .46) * .6) * (settings.drive ?? 1.3)) * .8 + sampleSine(result) * .5) * noteEnvelope(first);
  });
};
const eightBitTone = (note, settings, random) => {
  const value = midiFrequency(note.m);
  const value2 = settings.rel ?? .05;
  const value3 = settings.drive ?? 4;
  const value4 = settings.punch ?? 12;
  const value5 = decayMultiplier(settings.dec ?? 1.7);
  const callback = pitchContour(note, settings.glide ?? .09, 0, 0);
  const value6 = monoBuffer(sampleCount(note.dur + value2));
  const value7 = monoBuffer(value6.ch[0].length);
  const values = value6.ch[0];
  const value8 = value7.ch[0];
  const value9 = settings.warm ?? 1.25;
  const value10 = note.from === undefined ? value4 : 0;
  let result = 0;
  let result2 = 1;
  let result3 = 1;
  for (let index = 0; index < values.length; index++) {
    const ratio = index / audioSampleRate;
    if ((index & 7) === 0) {
      result3 = value * callback(ratio) * Math.pow(2, value10 * Math.exp(-ratio / .011) / 12) / audioSampleRate;
    }
    result += result3;
    if (ratio > .04) {
      result2 *= value5;
    }
    const value11 = sampleSine(result) * Math.min(1, ratio / .0012);
    const value12 = result2 * (ratio > note.dur ? Math.exp(-4.6 * (ratio - note.dur) / value2) : 1);
    values[index] = softClip(value11 * value9) / softClip(value9) * value12;
    value8[index] = softClip((value11 * (.35 + .65 * result2) + .14) * value3) * value12;
  }
  filterSamples(value8, "hp", 105, .7);
  filterSamples(value8, "lp", settings.top ?? 900, .7);
  mixIntoBuffer(value6, normalizePeak(value7), settings.dirt ?? .42);
  return value6;
};
// Pair each of 18 instrument names with a tone generator and overridable defaults, including an 11 ms strum interval and 7 kHz low-pass for nylon.
const instrumentRecipes = {
  piano: {
    tone: pianoTone,
    d: {
      drive: 1.2
    }
  },
  strings: {
    tone: stringTone,
    d: {}
  },
  nylon: {
    tone: nylonTone,
    d: {
      rel: .14,
      lp: 7e3,
      strum: .011
    }
  },
  twang: {
    tone: twangTone,
    d: {
      t60s: 5,
      loss: .12,
      pick: .1,
      pickup: .16,
      hard: 5200,
      rel: .3,
      mute: .3,
      drive: 1.6,
      lp: 4800,
      hp: 65,
      spring: .3
    }
  },
  zither: {
    tone: zitherTone,
    d: {
      lp: 11e3,
      space: .16,
      t60: .9,
      size: .8,
      tail: .5
    }
  },
  upright: {
    tone: uprightTone,
    d: {
      rel: .09,
      drive: 1.25,
      lp: 2400
    }
  },
  glock: {
    tone: glockTone,
    d: {
      max: 2.2,
      lp: 13e3
    }
  },
  bell: {
    tone: bellTone,
    d: {
      cho: .4
    }
  },
  cow: {
    tone: cowbellTone,
    d: {}
  },
  ep: {
    tone: electricPianoTone,
    d: {
      drive: 1.25,
      tremR: 4.2,
      tremD: .14,
      panTrem: 1,
      lp: 6500
    }
  },
  organ: {
    tone: organTone,
    d: {
      drive: 1.7,
      leslie: 6.3,
      lp: 5200
    }
  },
  sing: {
    tone: singingTone,
    d: {}
  },
  brass: {
    tone: brassTone,
    d: {
      drive: 1.3
    }
  },
  orch: {
    tone: orchestraTone,
    d: {
      drive: 1.6,
      grit: .8,
      space: .2,
      t60: .7,
      tail: .4
    }
  },
  lead: {
    tone: leadTone,
    d: {
      drive: 1.3
    }
  },
  flute: {
    tone: fluteTone,
    d: {}
  },
  eight: {
    tone: eightBitTone,
    d: {
      flat: 1
    }
  },
  synthbass: {
    tone: bassTone,
    d: {
      lp: 5e3,
      flat: 1
    }
  }
};
function springReverb(buffer, mix, random) {
  const values = buffer.ch[0];
  const value = values.length + sampleCount(.9);
  const value2 = stereoBuffer(value);
  for (let index = 0; index < 2; index++) {
    const rounded = Math.round(audioSampleRate * (index ? .041 : .0365));
    const float32Array = new Float32Array(rounded);
    const value3 = 46;
    const value4 = 7;
    const float32Array2 = new Float32Array(value3 * value4);
    const float32Array3 = new Float32Array(value3 * value4);
    const onePoleFilter = new OnePoleFilter(3300);
    const onePoleFilter2 = new OnePoleFilter(170);
    let result = 0;
    let result2 = 0;
    const value5 = value2.ch[index];
    const value6 = .58 + random.f() * .02;
    for (let index2 = 0; index2 < value; index2++) {
      let result3 = (index2 < values.length ? values[index2] : 0) + float32Array[result] * -.66;
      for (let index3 = 0; index3 < value3; index3++) {
        const value7 = index3 * value4 + result2;
        const value8 = value6 * result3 + float32Array2[value7] - value6 * float32Array3[value7];
        float32Array2[value7] = result3;
        float32Array3[value7] = value8;
        result3 = value8;
      }
      result2 = result2 + 1 === value4 ? 0 : result2 + 1;
      const value9 = onePoleFilter.tick(result3);
      const value10 = value9 - onePoleFilter2.tick(value9);
      float32Array[result] = value10;
      result = result + 1 === rounded ? 0 : result + 1;
      value5[index2] = (index2 < values.length ? values[index2] : 0) + value10 * mix * 1.5;
    }
  }
  return fadeEdges(value2, 0, .2);
}
// Apply overrides to the instrument defaults, share one seeded stream across notes in strum order and yield after each note and again before room processing and final leveling.
function* renderInstrumentNotes(instrumentName, midiNotes, durationSeconds, velocity, glideFromMidi, overrides, seed) {
  const recipe = instrumentRecipes[instrumentName];
  if (!recipe) {
    throw new Error(`unknown instrument ${instrumentName}`);
  }
  const settings = {
    ...recipe.d,
    ...overrides
  };
  const random = new SoundRandom(seed);
  let mix = null;
  const strumSeconds = settings.strum ?? 0;
  const timedNotes = [];
  for (let index = 0; index < midiNotes.length; index++) {
    timedNotes.push({
      at: index * strumSeconds,
      s: recipe.tone({
        m: midiNotes[index],
        dur: Math.max(.03, durationSeconds - index * strumSeconds),
        v: velocity,
        from: midiNotes.length === 1 ? glideFromMidi : undefined
      }, settings, random)
    });
    yield;
  }
  if (timedNotes.length === 1) {
    mix = timedNotes[0].s;
  } else {
    const maxValue = Math.max(...timedNotes.map(item => item.s.ch[0].length + sampleCount(item.at)));
    mix = timedNotes.some(item => item.s.ch.length === 2) ? stereoBuffer(maxValue) : monoBuffer(maxValue);
    for (const timedNote of timedNotes) {
      mixIntoBuffer(mix, timedNote.s, .7, timedNote.at);
    }
  }
  if (settings.drive) {
    normalizePeak(mix, .8);
    overdrive(mix, settings.drive);
  }
  filterBuffer(mix, "hp", settings.hp ?? 18);
  if (settings.lp) {
    filterBuffer(mix, "lp", settings.lp, .65);
  }
  if (settings.eqF) {
    filterBuffer(mix, "peak", settings.eqF, settings.eqQ ?? 1, settings.eqG ?? 3);
  }
  if (settings.wow) {
    wowAndFlutter(mix, random, settings.wow, settings.flutter ?? 0);
  }
  if (settings.crush) {
    quantizeBuffer(mix, settings.crush, settings.bits ?? 12);
  }
  if (settings.tremD) {
    mix = settings.panTrem ? ensureStereo(mix) : mix;
    const value = settings.tremR ?? 5;
    const value2 = settings.tremHard ?? 0;
    for (let index2 = 0; index2 < mix.ch.length; index2++) {
      for (let index3 = 0; index3 < mix.ch[index2].length; index3++) {
        let result = sampleSine(value * index3 / audioSampleRate + (settings.panTrem && index2 ? .5 : 0) + .25);
        if (value2) {
          result = softClip(result * (1 + value2 * 3)) / softClip(1 + value2 * 3);
        }
        mix.ch[index2][index3] *= 1 - settings.tremD * (.5 - .5 * result);
      }
    }
  }
  if (settings.leslie) {
    mix = ensureStereo(mix);
    const values = Float32Array.from(mix.ch[0]);
    for (let index4 = 0; index4 < 2; index4++) {
      for (let index5 = 0; index5 < values.length; index5++) {
        const value3 = sampleSine(settings.leslie * index5 / audioSampleRate + (index4 ? .28 : 0));
        const value4 = index5 - (.62 + .24 * value3) * .001 * audioSampleRate;
        const rounded = Math.floor(value4);
        mix.ch[index4][index5] = (rounded > 0 ? values[rounded] + (values[rounded + 1] - values[rounded]) * (value4 - rounded) : 0) * (.8 + .2 * value3);
      }
    }
  }
  if (settings.cho && mix.ch.length === 1) {
    mix = stereoChorus(mix, settings.choR ?? .55, settings.choD ?? 2.4, settings.cho);
  }
  if (settings.spring) {
    mix = springReverb(mix, settings.spring, random);
  }
  yield;
  if (settings.space) {
    mix = applyRoom(mix, {
      t60: settings.t60 ?? 1.4,
      size: settings.size ?? 1.2,
      wet: settings.space,
      damp: settings.damp ?? 4500,
      tail: settings.tail ?? .9,
      pre: settings.pre ?? .012
    });
  }
  if (settings.grit) {
    ageRecording(normalizePeak(mix), settings.grit);
  }
  trimSilence(fadeEdges(mix, 4e-4, .004), -52);
  if (settings.flat) {
    return normalizePeak(mix);
  }
  return normalizeLoudness(mix, -14);
}

export { renderInstrumentNotes }
