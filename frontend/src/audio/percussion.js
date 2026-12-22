// Synthesis primitives, filters and generated sounds. See issues 082.

import { PinkNoise, PulseOscillator, StateVariableFilter, ageRecording, applyRoom, audioSampleRate, decayMultiplier, ensureStereo, fadeEdges, filterBuffer, filterSamples, finishPercussion, mixIntoBuffer, monoBuffer, noiseBurst, normalizePeak, overdrive, sampleCount, sampleSine, sampleWave, scatterPitch, softClip, stereoBuffer, synthesizePartials, trimSilence } from './synthesis.js'

const synthesizeKick = ({
  f0: value = 52,
  punch: value2 = 2.7,
  sweep: value3 = .03,
  hold: value4 = .05,
  dec: value5 = .3,
  knock: value6 = .5,
  kf: value7 = 148,
  click: value8 = .45,
  tick: value9 = 3100,
  space: value10 = .12,
  drive: value11 = 1.9,
  push = 3,
  grit = .6,
  v: value12 = 1
}, second) => {
  const value13 = decayMultiplier(scatterPitch(second, value5, .04));
  const value14 = value2 * (.72 + .28 * value12);
  let result = 0;
  let result2 = 1;
  let result3 = 0;
  let result4 = 0;
  const value15 = sampleWave(value4 + value5 * 1.05 + .02, value18 => {
    result += value * (1 + value14 * Math.exp(-value18 / value3) + 4.5 * Math.exp(-value18 / .0032)) / audioSampleRate;
    if (value18 > value4) {
      result2 *= value13;
    }
    result3 += value7 * (1 + 1.9 * Math.exp(-value18 / .0065)) / audioSampleRate;
    result4 += value9 / audioSampleRate;
    return (softClip(sampleSine(result) * result2 * value11) / softClip(value11) + value6 * .9 * value12 * sampleSine(result3) * Math.exp(-value18 / .03) + value8 * .55 * value12 * sampleSine(result4) * Math.exp(-value18 / .003)) * Math.min(1, value18 / 3e-4);
  });
  mixIntoBuffer(value15, normalizePeak(noiseBurst(second, .04, scatterPitch(second, .018, .2), 1100, 8500, 2e-4)), value8 * .95 * value12 * second.range(.85, 1.1));
  mixIntoBuffer(value15, normalizePeak(noiseBurst(second, .08, .045, 180, 950, 8e-4)), value6 * .5 * value12);
  overdrive(value15, 1.3, .08);
  if (value10 > 0) {
    const options2 = {
      ch: [Float32Array.from(value15.ch[0])],
      sr: audioSampleRate
    };
    filterBuffer(filterBuffer(options2, "hp", 170), "lp", 4200);
    const value16 = applyRoom(options2, {
      t60: .26,
      size: .42,
      damp: 3600,
      wet: 1,
      tail: .2,
      low: 200,
      pre: .004
    });
    const value17 = monoBuffer(value16.ch[0].length);
    mixIntoBuffer(value17, value15);
    mixIntoBuffer(value17, {
      ch: [value16.ch[0]]
    }, value10);
    return finishPercussion(value17, {
      push,
      grit
    });
  }
  return finishPercussion(value15, {
    push,
    grit
  });
};
const synthesizeSubKick = ({
  f0: value = 41,
  dec: value2 = 1.1,
  punch: value3 = 2.4,
  sweep: value4 = .035,
  drive: value5 = 2.4,
  click: value6 = .3,
  push = 2
}, second) => {
  const value7 = decayMultiplier(value2);
  let result = 0;
  let result2 = 1;
  const value8 = sampleWave(value2, value9 => {
    result += value * (1 + value3 * Math.exp(-value9 / value4)) / audioSampleRate;
    if (value9 > .06) {
      result2 *= value7;
    }
    return softClip(sampleSine(result) * result2 * value5) * Math.min(1, value9 / .001);
  });
  mixIntoBuffer(value8, noiseBurst(second, .015, .01, 1500, 8e3), value6 * .5);
  return finishPercussion(filterBuffer(value8, "lp", 5200, .6), {
    push,
    grit: 0
  });
};
const synthesizeSnare = ({
  f: value = 192,
  body: value2 = .8,
  bdec: value3 = .13,
  crack: value4 = .9,
  wires: value5 = .75,
  dec: value6 = .2,
  lo: value7 = 1300,
  hi: value8 = 9500,
  tone: value9 = 3600,
  ring: value10 = .12,
  space: room = .4,
  t60 = .34,
  size = .5,
  gate = 0,
  drive: value11 = 1.8,
  push = 8,
  grit = .6,
  v: value12 = 1
}, second) => {
  const value13 = Math.max(value6, value3) * 1.15 + .03;
  const value14 = decayMultiplier(value3);
  const value15 = decayMultiplier(value3 * .62);
  const value16 = scatterPitch(second, value, .006);
  let result = 0;
  let result2 = .08;
  let result3 = 1;
  let result4 = 1;
  const value17 = sampleWave(value13, value22 => {
    const value23 = 1 + .85 * Math.exp(-value22 / .0085);
    result += value16 * value23 / audioSampleRate;
    result2 += value16 * 1.72 * value23 / audioSampleRate;
    result3 *= value14;
    result4 *= value15;
    return (sampleSine(result) * result3 + .6 * sampleSine(result2) * result4) * value2 * Math.min(1, value22 / 4e-4);
  });
  const value18 = noiseBurst(second, .09, scatterPitch(second, .036, .15), 800, 7500, 15e-5);
  filterSamples(value18.ch[0], "peak", 1900, .8, 8);
  mixIntoBuffer(value17, normalizePeak(value18), value4 * value12 * second.range(.9, 1.05));
  mixIntoBuffer(value17, synthesizePartials(.09, [{
    f: value * 2.5,
    a: .5,
    t: .05
  }, {
    f: 910,
    a: .42,
    t: .04
  }, {
    f: 1740,
    a: .4,
    t: .028
  }, {
    f: 2630,
    a: .25,
    t: .018
  }]), value4 * .55 * value12);
  if (value10 > 0) {
    mixIntoBuffer(value17, synthesizePartials(value13, [{
      f: value16 * 2.41,
      a: .5,
      t: .24
    }, {
      f: value16 * 3.63,
      a: .3,
      t: .17
    }]), value10);
  }
  const value19 = monoBuffer(value17.ch[0].length);
  const values = value19.ch[0];
  const value20 = decayMultiplier(.055);
  const value21 = decayMultiplier(scatterPitch(second, value6, .05) * (.7 + .3 * value12));
  let result5 = .6;
  let result6 = .62;
  let result7 = second.f();
  for (let index = 0; index < values.length; index++) {
    result7 += value16 / audioSampleRate;
    values[index] = second.bi() * (result5 + result6) * (1 + .3 * sampleSine(result7)) * Math.min(1, index / 70);
    result5 *= value20;
    result6 *= value21;
  }
  filterSamples(values, "hp", value7, .7);
  filterSamples(values, "lp", value8 * (.6 + .4 * value12), .6);
  filterSamples(values, "peak", value9, .8, 4);
  mixIntoBuffer(value17, normalizePeak(value19), value5);
  overdrive(normalizePeak(value17), value11, .05);
  return finishPercussion(value17, {
    room,
    t60,
    size,
    gate,
    push,
    grit
  });
};
const synthesizeRimshot = ({
  f: value = 480,
  dec: value2 = .07,
  wood: value3 = 1,
  space: room = .2,
  grit = .4
}, second) => {
  const value4 = synthesizePartials(.16, [{
    f: value,
    a: .5 * value3,
    t: value2 * 1.4
  }, {
    f: value * 3.58,
    a: .9,
    t: value2
  }, {
    f: value * 5.1,
    a: .55,
    t: value2 * .7
  }, {
    f: value * 7.9,
    a: .3,
    t: value2 * .45
  }], scatterPitch(second, 1, .006));
  mixIntoBuffer(value4, noiseBurst(second, .01, .006, 2500, 14e3, 1e-4), .7);
  overdrive(value4, 1.5);
  return finishPercussion(value4, {
    room,
    t60: .3,
    size: .45,
    push: 2,
    grit
  });
};
const synthesizeClap = ({
  n: value = 4,
  gap: value2 = .0105,
  dec: value3 = .16,
  fc: value4 = 1350,
  bright: value5 = .5,
  space: room = .35,
  t60 = .4,
  size = .6,
  gate = 0,
  push = 4,
  grit = .4
}, second) => {
  const value6 = monoBuffer(sampleCount(value * value2 + value3 + .05));
  for (let index = 0; index < value; index++) {
    const matches = index === value - 1;
    const value7 = noiseBurst(second, matches ? value3 + .04 : .02, matches ? value3 : .016, 520, 11e3);
    filterSamples(value7.ch[0], "bp", value4 * second.range(.9, 1.14), .9);
    mixIntoBuffer(value6, value7, (matches ? 1 : .8) * second.range(.8, 1), index * value2 * second.range(.86, 1.12));
  }
  mixIntoBuffer(value6, noiseBurst(second, value3 * .5, value3 * .4, 3800, 13e3), value5 * .35, (value - 1) * value2);
  overdrive(normalizePeak(value6), 1.9);
  return finishPercussion(value6, {
    room,
    t60,
    size,
    gate,
    damp: 6e3,
    push,
    grit
  });
};
const synthesizeFingerSnap = ({
  f: value = 2350,
  space: room = .4
}, second) => {
  const value2 = noiseBurst(second, .09, .028, 900, 12e3, 8e-4);
  filterSamples(value2.ch[0], "bp", value, 1.6);
  mixIntoBuffer(value2, noiseBurst(second, .02, .008, 4e3, 15e3), .25);
  mixIntoBuffer(value2, synthesizePartials(.08, [{
    f: value * .62,
    a: .25,
    t: .05
  }]), .6);
  return finishPercussion(value2, {
    room,
    t60: .42,
    size: .6,
    push: 2,
    grit: .4
  });
};
const cymbalPartials = [1, 1.482, 1.801, 2.546, 2.63, 3.897];
const synthesizeHat = ({
  f: value = 540,
  dec: value2 = .075,
  metal: value3 = .6,
  lo: value4 = 7200,
  hi: value5 = 15500,
  stick: value6 = .3,
  grit = .35,
  v: value7 = 1
}, second) => {
  const items = cymbalPartials.map(() => new PulseOscillator(second.f()));
  const value8 = scatterPitch(second, value2, .06);
  const value9 = decayMultiplier(value8);
  const value10 = decayMultiplier(Math.min(.03, value8 * .32));
  let result = .58;
  let result2 = .62;
  const value11 = sampleWave(value8 * 1.1 + .015, value12 => {
    let result3 = 0;
    for (let index = 0; index < 6; index++) {
      result3 += items[index].tick(value * cymbalPartials[index] * 2 / audioSampleRate);
    }
    result *= value9;
    result2 *= value10;
    return (result3 * .22 * value3 + second.bi() * (1.15 - value3)) * (result + result2 * value7) * Math.min(1, value12 / 2e-4);
  });
  filterSamples(value11.ch[0], "hp", value4 * (1.08 - .08 * value7), .8);
  filterSamples(value11.ch[0], "hp", value4 * .6, .7);
  filterSamples(value11.ch[0], "lp", value5 * (.72 + .28 * value7), .6);
  filterSamples(value11.ch[0], "peak", value4 * 1.25, 2, 3);
  if (value6 > 0) {
    mixIntoBuffer(value11, noiseBurst(second, .012, .007, 3200, 9e3, 1e-4), value6 * value7);
  }
  return finishPercussion(value11, {
    push: 2,
    grit
  });
};
const synthesizeCowbell = ({
  f: value = 560,
  dec: value2 = .3,
  q: value3 = 2.2,
  drive: value4 = 2,
  space: room = .12,
  grit = .5
}, second) => {
  const pulseOscillator = new PulseOscillator(second.f());
  const pulseOscillator2 = new PulseOscillator(second.f());
  const stateVariableFilter = new StateVariableFilter(value * 1.7, value3);
  const value5 = decayMultiplier(value2);
  const value6 = decayMultiplier(.05);
  let result = .5;
  let result2 = .8;
  const value7 = sampleWave(value2 * 1.05 + .02, value8 => {
    result *= value5;
    result2 *= value6;
    return stateVariableFilter.band(pulseOscillator.tick(value / audioSampleRate) + pulseOscillator2.tick(value * 1.482 / audioSampleRate)) * (result + result2) * Math.min(1, value8 / 3e-4);
  });
  overdrive(normalizePeak(value7), value4);
  return finishPercussion(filterBuffer(value7, "hp", value * .7), {
    room,
    t60: .3,
    size: .5,
    push: 2,
    grit
  });
};
const synthesizeCymbal = ({
  dec: value = 1.6,
  lo: value2 = 420,
  ping: value3 = 0,
  dense: value4 = 46,
  noise: value5 = .6,
  attack: value6 = .002
}, second) => {
  const value7 = stereoBuffer(sampleCount(value * 1.05));
  for (let index = 0; index < 2; index++) {
    const items = [];
    for (let index2 = 0; index2 < value4; index2++) {
      const ratio = index2 / value4;
      const value8 = value2 * Math.pow(15e3 / value2, Math.pow(ratio, .72)) * second.range(.94, 1.06);
      items.push({
        f: value8,
        a: (.35 + .65 * second.f()) * (.45 + .75 * ratio),
        t: value * second.range(.35, 1) * (1.15 - .6 * ratio)
      });
    }
    if (value3 > 0) {
      items.push({
        f: 3150,
        a: value3 * 7,
        t: .35
      }, {
        f: 4870,
        a: value3 * 5,
        t: .22
      }, {
        f: 1080,
        a: value3 * 3,
        t: .4
      });
    }
    const value9 = synthesizePartials(value * 1.05, items);
    const value10 = decayMultiplier(value * .75);
    let result = value5 * 9;
    const value11 = sampleWave(value, () => {
      result *= value10;
      return second.bi() * result;
    });
    filterSamples(value11.ch[0], "hp", 3200, .6);
    mixIntoBuffer(value9, value11, .5);
    const values = value9.ch[0];
    const value12 = value6 * audioSampleRate;
    for (let index3 = 0; index3 < Math.min(values.length, value12 * 3); index3++) {
      values[index3] *= 1 - Math.exp(-index3 / value12);
    }
    value7.ch[index].set(values.subarray(0, value7.ch[index].length));
  }
  filterBuffer(value7, "hp", value2, .7);
  return normalizePeak(trimSilence(value7, -50));
};
const synthesizeSwell = ({
  dur: value = 1,
  lo = 640
}, second) => {
  const value2 = synthesizeCymbal({
    dec: value * 1.15,
    lo,
    dense: 34,
    noise: .5
  }, second);
  const length = sampleCount(value);
  value2.ch = value2.ch.map(item => Float32Array.from({
    length
  }, (first, second2) => item[length - 1 - second2] ?? 0));
  return normalizePeak(fadeEdges(value2, .02, .003));
};
const synthesizeShaker = ({
  fc: value = 6800,
  dur: value2 = .075,
  attack: value3 = .028,
  q: value4 = .8,
  grit: value5 = 0
}, second) => {
  const value6 = sampleWave(value2 + .05, value7 => {
    const value8 = value7 < value3 ? Math.pow(value7 / value3, 1.6) : Math.exp(-(value7 - value3) / (value2 * .24));
    return second.bi() * value8 * (.65 + .35 * (second.f() > .72 ? 1.6 : .6));
  });
  filterSamples(value6.ch[0], "bp", value, value4);
  filterSamples(value6.ch[0], "hp", 2600, .7);
  return normalizePeak(trimSilence(ageRecording(value6, value5), -52));
};
const synthesizeTambourine = ({
  dec: value = .16,
  fc: value2 = 8200,
  n: value3 = 5
}, second) => {
  const value4 = monoBuffer(sampleCount(value + .06));
  for (let index = 0; index < value3; index++) {
    const items = [];
    for (let index2 = 0; index2 < 7; index2++) {
      items.push({
        f: value2 * second.range(.55, 1.6),
        a: second.range(.3, 1),
        t: value * second.range(.35, 1)
      });
    }
    mixIntoBuffer(value4, synthesizePartials(value + .04, items), second.range(.4, 1) * (index === 0 ? 1.3 : .7), index === 0 ? 0 : second.range(.001, .022));
  }
  mixIntoBuffer(value4, noiseBurst(second, .05, .03, 5e3, 15e3), 1.1);
  return normalizePeak(trimSilence(filterBuffer(value4, "hp", 3500), -54));
};
const synthesizeConga = ({
  f: value = 210,
  dec: value2 = .3,
  slap: value3 = .2,
  bend: value4 = .12,
  skin: value5 = .4
}, second) => {
  let result = 0;
  let result2 = 0;
  let result3 = 0;
  const value6 = decayMultiplier(value2);
  const value7 = decayMultiplier(value2 * .45);
  const value8 = decayMultiplier(value2 * .24);
  let result4 = 1;
  let result5 = 1;
  let result6 = 1;
  const value9 = sampleWave(value2 * 1.05 + .02, value11 => {
    const value12 = 1 + value4 * Math.exp(-value11 / .018);
    result += value * value12 / audioSampleRate;
    result2 += value * 1.593 * value12 / audioSampleRate;
    result3 += value * 2.296 * value12 / audioSampleRate;
    result4 *= value6;
    result5 *= value7;
    result6 *= value8;
    return (sampleSine(result) * result4 + (.3 + value3 * .4) * sampleSine(result2) * result5 + (.15 + value3 * .7) * sampleSine(result3) * result6) * Math.min(1, value11 / 8e-4);
  });
  const value10 = noiseBurst(second, .05, .022 + value3 * .02, 700, 3500 + value3 * 7e3);
  filterSamples(value10.ch[0], "peak", 1500 + value3 * 900, 1.4, 7);
  mixIntoBuffer(value9, value10, value5 + value3 * .9);
  overdrive(value9, 1.35, .04);
  return normalizePeak(trimSilence(value9, -56));
};
const synthesizeWoodBlock = ({
  f: value = 940,
  dec: value2 = .075,
  hollow: value3 = .5
}, second) => {
  const value4 = synthesizePartials(value2 * 1.3 + .02, [{
    f: value,
    a: 1,
    t: value2
  }, {
    f: value * 1.47,
    a: value3 * .6,
    t: value2 * .8
  }, {
    f: value * 2.72,
    a: .35,
    t: value2 * .45
  }, {
    f: value * 4.3,
    a: .18,
    t: value2 * .3
  }]);
  mixIntoBuffer(value4, noiseBurst(second, .008, .005, 1800, 9e3), .35);
  return normalizePeak(trimSilence(value4, -56));
};
const synthesizeSteel = ({
  f: value = 640,
  dec: value2 = .5,
  n: value3 = 14,
  spread: value4 = 1,
  body: value5 = 0,
  clang: value6 = .7,
  space: wet = .15,
  damp: value7 = .5
}, second) => {
  const items = [];
  for (let index = 0; index < value3; index++) {
    const ratio = index / value3;
    const value8 = 1 + Math.pow(index + .35 * second.f(), 1.38) * .52 * value4;
    items.push({
      f: value * value8,
      a: Math.pow(.86, index) * second.range(.5, 1),
      t: value2 * (1 - value7 * ratio) * second.range(.6, 1)
    });
  }
  if (value5 > 0) {
    items.push({
      f: value * .21,
      a: value5 * 1.6,
      t: value2 * 1.1
    }, {
      f: value * .34,
      a: value5,
      t: value2 * .8
    });
  }
  const value9 = synthesizePartials(value2 * 1.1 + .02, items);
  mixIntoBuffer(value9, noiseBurst(second, .03, .014, 1500, 13e3, 2e-4), value6 * 2);
  overdrive(normalizePeak(value9), 1.4);
  return normalizePeak(trimSilence(wet > 0 ? applyRoom(value9, {
    t60: .9,
    size: .9,
    wet,
    tail: .6
  }) : value9, -56));
};
const synthesizeTom = ({
  f: value = 92,
  dec: value2 = .6,
  bend: value3 = .35,
  stick: value4 = .4,
  space: wet = .2,
  drive: value5 = 1.6
}, second) => {
  let result = 0;
  let result2 = 0;
  let result3 = 0;
  const value6 = decayMultiplier(value2);
  const value7 = decayMultiplier(value2 * .5);
  const value8 = decayMultiplier(value2 * .35);
  let result4 = 1;
  let result5 = 1;
  let result6 = 1;
  const value9 = sampleWave(value2 * 1.05 + .02, value10 => {
    const value11 = 1 + value3 * Math.exp(-value10 / .045);
    result += value * value11 / audioSampleRate;
    result2 += value * 1.504 * value11 / audioSampleRate;
    result3 += value * 1.99 * value11 / audioSampleRate;
    result4 *= value6;
    result5 *= value7;
    result6 *= value8;
    return (sampleSine(result) * result4 + .42 * sampleSine(result2) * result5 + .25 * sampleSine(result3) * result6) * Math.min(1, value10 / .0012);
  });
  mixIntoBuffer(value9, noiseBurst(second, .06, .03, 300, 5200, 6e-4), value4 * 1.3);
  overdrive(value9, value5, .05);
  return normalizePeak(trimSilence(wet > 0 ? applyRoom(value9, {
    t60: .7,
    size: .8,
    wet,
    tail: .5,
    damp: 3500
  }) : value9, -54));
};
const synthesizeHeartbeat = ({
  a: value = 0
}, second) => {
  const value2 = value ? 58 : 47;
  let result = 0;
  let result2 = 1;
  const value3 = decayMultiplier(value ? .2 : .3);
  const value4 = sampleWave(.36, value5 => {
    result += value2 * (1 + .9 * Math.exp(-value5 / .02)) / audioSampleRate;
    result2 *= value3;
    return softClip(sampleSine(result) * result2 * 2.2) * Math.min(1, value5 / .006);
  });
  mixIntoBuffer(value4, noiseBurst(second, .09, .07, 70, 260, .004), 1.2);
  filterBuffer(value4, "lp", 420, .6);
  return normalizePeak(trimSilence(ensureStereo(applyRoom(value4, {
    t60: .9,
    size: 1.2,
    wet: .14,
    damp: 500,
    low: 60,
    tail: .5
  })), -52));
};
const synthesizeRiser = ({
  dur: value = 2,
  tone: value2 = 0,
  lo: value3 = 300,
  hi: value4 = 9e3
}, second) => {
  const value5 = stereoBuffer(sampleCount(value + .05));
  for (let index = 0; index < 2; index++) {
    const stateVariableFilter = new StateVariableFilter(value3, 2);
    const pinkNoise = new PinkNoise(second);
    const values = value5.ch[index];
    let result = .25 * index;
    for (let index2 = 0; index2 < values.length; index2++) {
      const minValue = Math.min(1, index2 / (value * audioSampleRate));
      if ((index2 & 31) === 0) {
        stateVariableFilter.set(value3 * Math.pow(value4 / value3, minValue * minValue), 1.2 + 2.2 * minValue);
      }
      const value6 = Math.pow(minValue, 2.2) * (index2 / audioSampleRate > value ? Math.exp(-(index2 / audioSampleRate - value) / .006) : 1);
      result += value2 * Math.pow(2, minValue * (index ? 1.01 : .99)) / audioSampleRate;
      stateVariableFilter.tick(pinkNoise.tick() * 2.2 + (value2 > 0 ? .25 * (sampleSine(result) + .5 * sampleSine(result * 2.003)) : 0));
      values[index2] = (stateVariableFilter.bp * .8 + stateVariableFilter.lp * .15) * value6;
    }
  }
  return normalizePeak(fadeEdges(value5, .02, .006), .8);
};
const synthesizeImpact = ({
  f: f0 = 44,
  dec: value = 1.4,
  bright: value2 = .5,
  low: value3 = 0
}, second) => {
  const value4 = synthesizeSubKick({
    f0,
    dec: value * .8,
    punch: 3.4,
    drive: 2
  }, second);
  const value5 = ensureStereo(mixIntoBuffer(monoBuffer(sampleCount(value)), value4, .95));
  for (let index = 0; index < 2; index++) {
    const value6 = noiseBurst(second, value, value * .7, 180, 7e3, .001);
    mixIntoBuffer({
      ch: [value5.ch[index]],
      sr: audioSampleRate
    }, value6, .32);
    mixIntoBuffer({
      ch: [value5.ch[index]],
      sr: audioSampleRate
    }, noiseBurst(second, .5, .35, 5e3, 15e3, .001), value2 * .45);
  }
  if (value3) {
    filterBuffer(filterBuffer(value5, "hp", value3), "hp", value3);
  }
  return normalizePeak(trimSilence(applyRoom(value5, {
    t60: 1.6,
    size: 1.4,
    wet: .16,
    tail: .8
  }), -50));
};
const synthesizeDrip = ({
  f: value = 620,
  up: value2 = 1.1,
  dec: value3 = .13,
  space: wet = .5
}, second) => {
  let result = 0;
  const value4 = sampleWave(value3 * 1.3, value5 => {
    result += value * (1 + value2 * Math.min(1, value5 / .045) ** 1.6) / audioSampleRate;
    return sampleSine(result) * Math.exp(-value5 / (value3 * .3)) * Math.min(1, value5 / .0015);
  });
  mixIntoBuffer(value4, noiseBurst(second, .012, .007, 2500, 11e3), .12);
  return normalizePeak(trimSilence(applyRoom(value4, {
    t60: 1.5,
    size: 1.3,
    wet,
    damp: 7e3,
    tail: .9
  }), -52));
};
const synthesizeRattle = ({
  dur: value = 2,
  rate: value2 = 22
}, second) => {
  const value3 = monoBuffer(sampleCount(value));
  const rounded = Math.round(value * value2);
  for (let index = 0; index < rounded; index++) {
    const value4 = index / rounded * value;
    mixIntoBuffer(value3, noiseBurst(second, .02, .012, 900, 4200), second.range(.35, .6) * (index % 4 === 0 ? 1.35 : 1), value4);
    mixIntoBuffer(value3, noiseBurst(second, .012, .008, 2400, 7e3), second.range(.12, .26), value4 + .4 / value2);
  }
  return normalizePeak(value3, .7);
};

export { synthesizeClap, synthesizeConga, synthesizeCowbell, synthesizeCymbal, synthesizeDrip, synthesizeFingerSnap, synthesizeHat, synthesizeHeartbeat, synthesizeImpact, synthesizeKick, synthesizeRattle, synthesizeRimshot, synthesizeRiser, synthesizeShaker, synthesizeSnare, synthesizeSteel, synthesizeSwell, synthesizeTambourine, synthesizeTom, synthesizeWoodBlock }
