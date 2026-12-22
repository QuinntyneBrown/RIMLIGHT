// Synthesis primitives, filters and generated sounds. See issues 082.

import { OnePoleFilter, PinkNoise, SawOscillator, StateVariableFilter, applyRoom, audioSampleRate, fadeEdges, filterBuffer, filterSamples, mixIntoBuffer, monoBuffer, noiseBurst, normalizePeak, sampleCount, sampleSine, softClip, stereoBuffer, trimSilence } from './synthesis.js'

const crowdSampleRate = audioSampleRate / 2;
const crowdFrameCount = duration => Math.max(2, Math.round(duration * crowdSampleRate));
function upsampleCrowd(left, right, z) {
  const value = stereoBuffer(left.length * 2);
  [left, right].forEach((values, index) => {
    const value2 = value.ch[index];
    const length = values.length;
    for (let index2 = 0; index2 < length; index2++) {
      value2[index2 * 2] = values[index2];
      value2[index2 * 2 + 1] = .5 * (values[index2] + (index2 + 1 < length ? values[index2 + 1] : z ? values[0] : 0));
    }
    filterSamples(value2, "lp", 8800, .6);
  });
  return value;
}
const vowelFormants = [[740, 1180, 2600, .62, .2], [560, 1780, 2550, .45, .24], [470, 850, 2500, .5, .1], [320, 690, 2350, .3, .06], [300, 2250, 2950, .3, .2], [610, 1200, 2500, .45, .14], [600, 900, 2550, .6, .1]];
function addCrowdVoice(values, value, value2, value3, color, value4, value5) {
  const length = values.length;
  const sawOscillator = new SawOscillator(value4.f());
  const stateVariableFilter = new StateVariableFilter();
  const stateVariableFilter2 = new StateVariableFilter();
  const stateVariableFilter3 = new StateVariableFilter();
  const onePoleFilter = new OnePoleFilter(color.tilt * 2);
  const onePoleFilter2 = new OnePoleFilter(color.far * 2);
  const onePoleFilter3 = new OnePoleFilter(150);
  const vowelFormant = vowelFormants[color.a];
  const vowelFormant2 = vowelFormants[color.b];
  const value6 = value4.range(.92, 1.12);
  const ratio = (color.pan + 1) * Math.PI / 4;
  const value7 = Math.cos(ratio) * color.g;
  const value8 = Math.sin(ratio) * color.g;
  let result = 0;
  let result2 = 0;
  for (let index = 0; index < value3; index++) {
    const ratio2 = index / value3;
    if ((index & 31) === 0) {
      const apply = value12 => (vowelFormant[value12] + (vowelFormant2[value12] - vowelFormant[value12]) * ratio2) * value6 * 2;
      stateVariableFilter.set(apply(0), 7);
      stateVariableFilter2.set(apply(1), 9);
      stateVariableFilter3.set(apply(2), 10);
      result = color.f0(ratio2) / crowdSampleRate;
      result2 = color.env(ratio2);
    }
    const value9 = 1 + color.rough * onePoleFilter3.tick(value4.bi()) * 5;
    const value10 = onePoleFilter.tick(sawOscillator.tick(result * value9)) + value4.bi() * color.breath;
    const value11 = onePoleFilter2.tick(stateVariableFilter.band(value10) + vowelFormant[3] * stateVariableFilter2.band(value10) + vowelFormant[4] * stateVariableFilter3.band(value10)) * result2;
    let result3 = value2 + index;
    if (result3 >= length) {
      if (!value5) {
        return;
      }
      result3 -= length;
    }
    values[result3] += value11 * value7;
    value[result3] += value11 * value8;
  }
}
const syllableEnvelope = (phase, attack, release) => Math.min(1, phase / attack) * Math.min(1, (1 - phase) / release);
function* synthesizeMurmur({
  n: value = 34,
  dur: value2 = 8,
  pitch: value3 = 1,
  lively: value4 = .3
}, second) {
  const value5 = crowdFrameCount(value2);
  const float32Array = new Float32Array(value5);
  const float32Array2 = new Float32Array(value5);
  for (let index = 0; index < value; index++) {
    const value6 = (second.f() > .5 ? second.range(98, 150) : second.range(170, 245)) * value3;
    const pan = second.range(-1, 1);
    const value7 = Math.pow(second.f(), 1.4) * .8 + .2;
    const far = second.range(1500, 3600);
    const value8 = second.int(value5);
    let result = 0;
    for (; result < value5 - crowdFrameCount(.5);) {
      const value9 = 3 + second.int(9);
      const value10 = second.range(.11, .2);
      for (let index2 = 0; index2 < value9 && result < value5 - crowdFrameCount(.4); index2++) {
        const value11 = crowdFrameCount(value10 * second.range(.75, 1.5));
        const value12 = 1.12 - .2 * (index2 / value9) + second.gauss() * .05 + (second.f() < .15 + value4 * .3 ? .16 : 0);
        const value13 = value6 * value12;
        const value14 = second.int(7);
        addCrowdVoice(float32Array, float32Array2, (value8 + result) % value5, value11, {
          f0: value20 => value13 * (1 + .05 * (.5 - value20)),
          env: value20 => Math.pow(syllableEnvelope(value20, .3, .45), .8),
          a: value14,
          b: second.f() > .6 ? second.int(7) : value14,
          tilt: 750 + 700 * value4,
          breath: .05,
          rough: .1,
          far,
          g: value7 * second.range(.5, 1),
          pan
        }, second, true);
        if (second.f() < .35) {
          const value15 = second.range(.02, .05);
          const value16 = crowdFrameCount(value15);
          const onePoleFilter = new OnePoleFilter(second.range(1800, 3600) * 2);
          for (let index3 = 0; index3 < value16; index3++) {
            const value17 = second.bi() * .09 * value7 * Math.sin(Math.PI * index3 / value16);
            const value18 = value17 - onePoleFilter.tick(value17);
            const value19 = (value8 + result + value11 + index3) % value5;
            float32Array[value19] += value18 * (.5 - pan * .4);
            float32Array2[value19] += value18 * (.5 + pan * .4);
          }
        }
        result += value11 + crowdFrameCount(second.range(0, .05));
      }
      result += crowdFrameCount(second.range(.25, 1.6) * (1.2 - value4 * .6));
    }
    if (index % 3 === 2) {
      yield;
    }
  }
  return normalizePeak(filterBuffer(filterBuffer(upsampleCrowd(float32Array, float32Array2, true), "hp", 130), "hi", 1e3, .7, 8), .9);
}
const shapeCrowdTone = (buffer, brightness) => filterBuffer(filterBuffer(buffer, "peak", 480, .8, -brightness / 2), "hi", 1600, .7, brightness);
function addCrowdNoise(value, value2, value3, value4, value5 = 0) {
  const value6 = Array.from({
    length: 18
  }, () => {
    const value9 = noiseBurst(value2, .045, value2.range(.01, .022), 600, value2.range(5e3, 11500), 5e-4);
    filterSamples(value9.ch[0], "bp", value2.range(1100, 3e3), .8);
    return normalizePeak(value9);
  });
  const value7 = value.ch[0].length / audioSampleRate - .06 - value5;
  for (let index = 0; index < value3 * value7; index++) {
    const value8 = value2.f();
    mixIntoBuffer(value, value2.pick(value6), value4 * value2.range(.2, 1) * (value5 ? Math.min(1, value8 * 6) * (1 - value8) : 1), value5 + value8 * value7, value2.range(-1, 1));
  }
}
function* synthesizeCheer({
  n: value = 40,
  dur: value2 = 6.5,
  pitch: value3 = 1,
  wild: value4 = .5
}, second) {
  const value5 = crowdFrameCount(value2);
  const float32Array = new Float32Array(value5);
  const float32Array2 = new Float32Array(value5);
  for (let index = 0; index < value; index++) {
    const value6 = (second.f() > .55 ? second.range(165, 260) : second.range(270, 430)) * value3;
    const pan = second.range(-1, 1);
    const value7 = Math.pow(second.f(), 1.3) * .75 + .25;
    const far = second.range(2400, 5200) + 2600 * value4;
    const value8 = second.int(value5);
    let result = 0;
    for (; result < value5 - crowdFrameCount(1.6);) {
      const value9 = second.f() < .35 ? crowdFrameCount(second.range(.14, .3)) : crowdFrameCount(second.range(.4, .8 + .8 * value4));
      const value10 = second.range(.06, .24);
      const value11 = second.pick([0, 0, 1, 2, 5, 6]);
      const value12 = value6 * second.range(.9, 1.18);
      addCrowdVoice(float32Array, float32Array2, (value8 + result) % value5, value9, {
        f0: value15 => value12 * (1 - .1 + value10 * Math.sin(Math.PI * Math.min(1, value15 * 1.25)) - .16 * Math.max(0, value15 - .6)),
        env: value15 => syllableEnvelope(value15, .12, .4),
        a: value11,
        b: second.f() > .5 ? second.pick([0, 2, 5]) : value11,
        tilt: 2200 + 1400 * value4,
        breath: .12 + .1 * value4,
        rough: .25 + .5 * value4,
        far,
        g: value7 * second.range(.6, 1),
        pan
      }, second, true);
      result += value9 + crowdFrameCount(second.range(.05, 1.1 - .7 * value4));
    }
    if (index % 2 === 1) {
      yield;
    }
  }
  const pinkNoise = new PinkNoise(second);
  const pinkNoise2 = new PinkNoise(second);
  const stateVariableFilter = new StateVariableFilter(1150 * 2, .55);
  const stateVariableFilter2 = new StateVariableFilter(1350 * 2, .55);
  for (let index2 = 0; index2 < value5; index2++) {
    const value13 = .72 + .28 * sampleSine(index2 / value5 * 3) * sampleSine(index2 / value5 * 7 + .2);
    float32Array[index2] += stateVariableFilter.band(pinkNoise.tick()) * (.9 + 1.3 * value4) * value13;
    float32Array2[index2] += stateVariableFilter2.band(pinkNoise2.tick()) * (.9 + 1.3 * value4) * value13;
  }
  const value14 = normalizePeak(shapeCrowdTone(filterBuffer(upsampleCrowd(float32Array, float32Array2, true), "hp", 160), 6));
  yield;
  addCrowdNoise(value14, second, 60 + 170 * value4, .1 + .16 * value4);
  return normalizePeak(overlapLoop(value14, .35), .95);
}
function overlapLoop(buffer, duration) {
  const value = sampleCount(duration);
  const value2 = buffer.ch[0].length - value;
  buffer.ch = buffer.ch.map(values => {
    const value3 = values.slice(0, value2);
    for (let index = 0; index < value; index++) {
      const ratio = index / value;
      value3[index] = values[index] * Math.sqrt(ratio) + values[value2 + index] * Math.sqrt(1 - ratio);
    }
    return value3;
  });
  return buffer;
}
function* synthesizeReaction({
  kind: value = 0,
  n: value2 = 42,
  pitch: value3 = 1,
  dur: value4 = 0,
  v: value5 = .7
}, second) {
  const value6 = value4 || [1.35, 1.6, .75, 3.4, 1.8, 1.7][value];
  const value7 = crowdFrameCount(value6 + .35);
  const float32Array = new Float32Array(value7);
  const float32Array2 = new Float32Array(value7);
  if (value !== 2) {
    for (let index = 0; index < value2; index++) {
      const matches = second.f() > .45;
      const value8 = (matches ? second.range(118, 190) : second.range(205, 330)) * value3;
      const pan = second.range(-1, 1);
      const value9 = Math.pow(second.f(), 1.2) * .7 + .3;
      const value10 = Math.abs(second.gauss()) * (value === 5 ? .035 : value === 3 ? .07 : .09);
      const value11 = crowdFrameCount(Math.max(.2, (value6 - value10) * second.range(.62, .98)));
      const color = {
        f0: () => value8,
        env: value26 => syllableEnvelope(value26, .12, .5),
        a: 3,
        b: 2,
        tilt: 1300 + 1200 * value5,
        breath: .07,
        rough: .12,
        far: second.range(2200, 4800),
        g: value9,
        pan
      };
      if (value === 0) {
        const value12 = second.range(.14, .34);
        const value13 = second.range(.55, .78);
        color.f0 = value26 => value8 * (1 + value12 * Math.sin(Math.PI / 2 * Math.min(1, value26 / value13)) - .22 * Math.max(0, value26 - value13));
        color.env = value26 => Math.pow(Math.min(1, value26 / .45), 1.3) * Math.min(1, (1 - value26) / .32);
      } else if (value === 1) {
        const value14 = second.range(.2, .36);
        color.a = second.f() > .35 ? 6 : 0;
        color.b = 2;
        color.f0 = value26 => value8 * 1.12 * (1 - value14 * Math.pow(value26, .8));
        color.env = value26 => Math.min(1, value26 / .1) * Math.pow(1 - value26, 1.1);
      } else if (value === 5) {
        const value15 = value8 * second.range(1.1, 1.45);
        const value16 = second.range(.12, .26);
        const value17 = second.range(.3, .5);
        color.a = 2;
        color.b = second.f() > .5 ? 2 : 6;
        color.f0 = value26 => value15 * (1 + value16 * Math.min(1, value26 / .09) - (value16 + value17) * Math.pow(Math.max(0, value26 - .16) / .84, 1.3));
        color.env = value26 => Math.min(1, value26 / .035) * Math.pow(1 - value26, .75);
        color.tilt = 2700;
        color.breath = .14;
        color.rough = .5;
      } else {
        const value18 = value8 * second.range(1.25, 1.75);
        const value19 = second.range(.05, .2);
        color.a = second.pick([0, 0, 1, 5]);
        color.b = second.pick([0, 2]);
        color.f0 = value26 => value18 * (1 + value19 * Math.sin(Math.PI * Math.min(1, value26 * 1.6)) - .2 * value26);
        color.env = value26 => Math.min(1, value26 / .05) * Math.pow(1 - value26, value === 3 ? .85 : 1.2);
        color.tilt = 3200;
        color.breath = .22;
        color.rough = .65;
      }
      addCrowdVoice(float32Array, float32Array2, crowdFrameCount(value10), value11, color, second, false);
      if (value === 3 && second.f() < .7) {
        const value20 = value10 + value6 * second.range(.35, .6);
        const value21 = value8 * second.range(1.2, 1.7);
        addCrowdVoice(float32Array, float32Array2, crowdFrameCount(value20), crowdFrameCount(value6 * second.range(.25, .42)), {
          ...color,
          f0: value26 => value21 * (1.05 - .22 * value26),
          env: value26 => syllableEnvelope(value26, .1, .6),
          g: value9 * .6
        }, second, false);
      }
      if (index % 4 === 3) {
        yield;
      }
    }
  }
  const value22 = [.35, .3, 1.6, 2.6, 1.8, .8][value];
  const pinkNoise = new PinkNoise(second);
  const pinkNoise2 = new PinkNoise(second);
  const stateVariableFilter = new StateVariableFilter(1e3, .6);
  const stateVariableFilter2 = new StateVariableFilter(1e3, .6);
  for (let index2 = 0; index2 < value7; index2++) {
    const ratio = index2 / crowdSampleRate;
    const minValue = Math.min(1, ratio / value6);
    if ((index2 & 31) === 0) {
      const value23 = value === 2 ? 1500 + 2600 * minValue : value === 0 ? 700 + 500 * minValue : 1500 - 500 * minValue;
      stateVariableFilter.set(value23 * 2, .6);
      stateVariableFilter2.set(value23 * 2.16, .6);
    }
    const value24 = value === 2 ? Math.pow(Math.sin(Math.PI * Math.min(1, minValue * 1.02)), 1.5) : value === 0 ? Math.sin(Math.PI * minValue) ** 2 : value === 1 || value === 5 ? Math.min(1, ratio / .05) * Math.pow(1 - minValue, 1.3) : Math.pow(Math.min(1, ratio / .2), 1.4) * Math.pow(1 - minValue, 1.3);
    float32Array[index2] += stateVariableFilter.band(pinkNoise.tick()) * value24 * value22;
    float32Array2[index2] += stateVariableFilter2.band(pinkNoise2.tick()) * value24 * value22;
  }
  yield;
  const value25 = shapeCrowdTone(filterBuffer(upsampleCrowd(float32Array, float32Array2, false), "hp", 140), [3, 2, 0, 6, 6, 4][value]);
  if (value >= 3) {
    for (const item of value25.ch) {
      for (let index3 = 0; index3 < item.length; index3++) {
        item[index3] = softClip(item[index3] * .5);
      }
    }
    normalizePeak(value25);
    if (value < 5) {
      addCrowdNoise(value25, second, value === 3 ? 190 : 110, .24, .35);
    }
  }
  return normalizePeak(trimSilence(fadeEdges(applyRoom(value25, {
    t60: 1.1,
    size: 1.5,
    wet: .14,
    tail: .5,
    damp: 3600
  }), .004, .15), -50));
}
const clapLeadSeconds = .045;
const synthesizeClaps = ({
  n: value = 26,
  spread: value2 = .016
}, second) => {
  const value3 = stereoBuffer(sampleCount(.34));
  for (let index = 0; index < value; index++) {
    const value4 = noiseBurst(second, .06, second.range(.012, .026), 500, second.range(3200, 9e3), 6e-4);
    const value5 = second.range(850, 2300);
    filterSamples(value4.ch[0], "bp", value5, 1.1);
    mixIntoBuffer(value3, normalizePeak(value4), second.range(.25, 1), Math.max(0, clapLeadSeconds + second.gauss() * value2), second.range(-1, 1));
  }
  return normalizePeak(trimSilence(applyRoom(value3, {
    t60: .6,
    size: 1.2,
    wet: .2,
    tail: .3
  }), -50));
};
const synthesizeFingerWhistle = (params, random) => {
  const value = monoBuffer(sampleCount(1.1));
  const value2 = value.ch[0];
  const value3 = random.range(1750, 2500);
  const value4 = random.int(3);
  const value5 = [.42, .75, .6][value4];
  const stateVariableFilter = new StateVariableFilter(value3, 6);
  let result = 0;
  for (let index = 0; index < sampleCount(value5); index++) {
    const ratio = index / audioSampleRate;
    const ratio2 = ratio / value5;
    const value6 = value3 * (value4 === 0 ? .72 + .42 * Math.min(1, ratio2 * 2.4) : value4 === 1 ? .7 + .5 * Math.sin(Math.PI * Math.min(1, ratio2 * 1.3)) - .12 * ratio2 : .75 + .38 * (ratio2 * 2 % 1) ** .6);
    result += value6 * (1 + .012 * sampleSine(ratio * 27)) / audioSampleRate;
    const value7 = value4 === 2 ? Math.sin(Math.PI * (ratio2 * 2 % 1)) ** .5 : 1;
    if ((index & 31) === 0) {
      stateVariableFilter.set(value6, 6);
    }
    value2[index] = (sampleSine(result) + .12 * sampleSine(result * 2) + stateVariableFilter.band(random.bi()) * .5) * syllableEnvelope(ratio2, .06, .2) * value7;
  }
  return normalizePeak(trimSilence(applyRoom(value, {
    t60: 1.3,
    size: 1.5,
    wet: .45,
    tail: .8,
    damp: 5200
  }), -48));
};
const synthesizeEffort = ({
  kind: value = 0,
  v: value2 = .6
}, second) => {
  const value3 = sampleCount([.22, .17, .36][value] * second.range(.9, 1.15));
  const value4 = monoBuffer(value3);
  const value5 = value4.ch[0];
  const value6 = second.range(.95, 1.08);
  const items = [new StateVariableFilter(), new StateVariableFilter(), new StateVariableFilter()];
  const stateVariableFilter = new StateVariableFilter(5400 * value6, .7);
  const onePoleFilter = new OnePoleFilter([30, 110, 70][value]);
  const [value7, value8] = [[[540, 1380, 2550], [430, 1120, 2400]], [[780, 1260, 2650], [600, 1180, 2500]], [[720, 1150, 2500], [420, 930, 2300]]][value];
  for (let index = 0; index < value3; index++) {
    const ratio = index / value3;
    if ((index & 31) === 0) {
      items.forEach((target, index2) => target.set((value7[index2] + (value8[index2] - value7[index2]) * ratio) * value6, 3 + index2));
    }
    const value9 = Math.pow(1 - ratio, 1.6) + (value === 2 ? .45 * Math.exp(-(((ratio - .62) / .09) ** 2)) : 0);
    const value10 = second.bi() * onePoleFilter.tick(value9) ** 1.5;
    value5[index] = items[0].band(value10) + .75 * items[1].band(value10) + .5 * items[2].band(value10) + stateVariableFilter.band(value10) * (.05 + .13 * value2);
  }
  return normalizePeak(trimSilence(fadeEdges(filterBuffer(value4, "hp", 220), .002, .03), -48));
};

export { clapLeadSeconds, overlapLoop, synthesizeCheer, synthesizeClaps, synthesizeEffort, synthesizeFingerWhistle, synthesizeMurmur, synthesizeReaction }
