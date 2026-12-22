// Track queue, catalog, music selection and playback. See issues 084.

import { OnePoleFilter, SawOscillator, ageRecording, applyRoom, audioSampleRate, compressBuffer, fadeEdges, filterBuffer, filterSamples, limitPeaks, mixIntoBuffer, monoBuffer, normalizePeak, overdrive, sampleCount, stereoBuffer, trimSilence } from './synthesis.js'

const chantOnset = [[0, 560, 1700, 2550, 0, 0], [.014, 560, 1700, 2550, 0, .75]];
const chantFormants = {
  hey: {
    keys: [...chantOnset, [.05, 600, 1720, 2550, .35, .6], [.075, 680, 1740, 2550, 1, .12], [.19, 560, 1900, 2620, 1, .05], [.33, 400, 2120, 2760, .75, .05], [.42, 360, 2160, 2780, 0, .1]],
    tune: [[0, .98], [.12, 1.2], [.24, 1.08], [.42, .76]]
  },
  oh: {
    keys: [[0, 560, 950, 2450, 0, .1], [.014, 580, 960, 2450, 1, .12], [.15, 560, 920, 2430, 1, .06], [.32, 430, 790, 2350, .8, .05], [.44, 380, 730, 2300, 0, .08]],
    tune: [[0, 1.02], [.09, 1.16], [.25, 1], [.44, .72]]
  },
  uh: {
    keys: [[0, 720, 1200, 2480, 0, .2], [.01, 740, 1210, 2480, 1, .2], [.1, 700, 1180, 2450, .95, .1], [.165, 620, 1120, 2400, .55, .15], [.19, 600, 1100, 2400, 0, .25], [.25, 600, 1100, 2400, 0, 0]],
    tune: [[0, 1.1], [.05, 1.04], [.19, .78]]
  },
  what: {
    keys: [[0, 330, 640, 2250, 0, .05], [.02, 330, 640, 2250, .6, .1], [.055, 430, 820, 2300, .95, .08], [.11, 760, 1220, 2450, 1, .1], [.19, 740, 1300, 2500, 1, .06], [.225, 540, 1560, 2620, .5, .05], [.238, 500, 1650, 2650, 0, 0], [.33, 500, 1650, 2650, 0, 0]],
    tune: [[0, .9], [.12, 1.18], [.24, 1.04]],
    spit: [.268, .05, 2600, 7800, .42]
  },
  yeah: {
    keys: [[0, 300, 2180, 2950, 0, .05], [.02, 300, 2180, 2950, .7, .08], [.06, 360, 2120, 2880, 1, .08], [.15, 690, 1720, 2560, 1, .08], [.32, 730, 1420, 2470, .85, .08], [.47, 640, 1290, 2420, 0, .12]],
    tune: [[0, 1], [.11, 1.2], [.28, .98], [.47, .7]]
  },
  woo: {
    keys: [[0, 320, 640, 2250, 0, .05], [.03, 320, 640, 2250, .7, .08], [.1, 380, 740, 2250, 1, .06], [.36, 370, 840, 2230, .95, .06], [.56, 340, 820, 2200, 0, .1]],
    tune: [[0, .86], [.1, 1.05], [.3, 1.5], [.44, 1.46], [.56, 1.1]]
  },
  ay: {
    keys: [[0, 660, 1720, 2550, 0, .1], [.012, 680, 1730, 2550, 1, .12], [.12, 600, 1850, 2600, 1, .05], [.26, 410, 2110, 2750, .8, .05], [.34, 370, 2150, 2780, 0, .1]],
    tune: [[0, 1.12], [.08, 1.2], [.2, 1.02], [.34, .8]]
  },
  ahh: {
    keys: [[0, 640, 1350, 2600, 0, .5], [.02, 720, 1330, 2560, 1, .25], [.3, 780, 1240, 2500, 1, .1], [.62, 700, 1150, 2450, .7, .1], [.74, 640, 1100, 2400, 0, 0]],
    tune: [[0, 1.05], [.2, 1], [.74, .86]]
  },
  huh: {
    keys: [[0, 640, 1250, 2500, 0, .3], [.012, 660, 1260, 2500, .3, 1], [.08, 640, 1230, 2480, .25, .8], [.2, 600, 1180, 2450, 0, 0]],
    tune: [[0, 1], [.2, .7]]
  },
  dum: {
    keys: [[0, 420, 900, 2200, 0, 0], [.004, 480, 950, 2200, 1, .15], [.05, 340, 760, 2200, 1, 0], [.12, 290, 900, 2200, .5, 0], [.17, 280, 950, 2200, 0, 0]],
    tune: [[0, 1.5], [.05, .95], [.17, .6]],
    spit: [0, .014, 200, 2400, .7]
  },
  tcha: {
    keys: [[0, 700, 1500, 2700, 0, 0], [.036, 720, 1450, 2650, 0, .3], [.046, 780, 1330, 2600, 1, .2], [.09, 760, 1260, 2550, .8, .1], [.125, 700, 1220, 2500, 0, .1]],
    tune: [[0, 1.25], [.06, 1.2], [.125, .9]],
    spit: [0, .05, 2300, 7200, 1]
  },
  ka: {
    keys: [[0, 700, 1500, 2400, 0, 0], [.016, 760, 1400, 2450, .9, .3], [.06, 740, 1260, 2500, .7, .1], [.085, 700, 1220, 2500, 0, 0]],
    tune: [[0, 1.2], [.085, .95]],
    spit: [0, .022, 1300, 6200, 1]
  }
};
const chantPresets = Object.values(chantFormants);
const chantIndex = word => Object.keys(chantFormants).indexOf(word);
const chantById = word => chantFormants[word];
const upperFormants = [3500, 4400];
const voiceBandwidths = [95, 115, 170, 260, 330];
function synthesizeChantVoice(phrase, pitch, formantScale, rasp, durationScale, random) {
  const value = phrase.keys[phrase.keys.length - 1][0] * durationScale;
  const value2 = sampleCount(value + .01);
  const float32Array = new Float32Array(value2);
  const sawOscillator = new SawOscillator(random.f());
  const sawOscillator2 = new SawOscillator(random.f());
  const onePoleFilter = new OnePoleFilter(130);
  const onePoleFilter2 = new OnePoleFilter(8e3);
  const float64Array = new Float64Array(5);
  const float64Array2 = new Float64Array(5);
  const float64Array3 = new Float64Array(5);
  const float64Array4 = new Float64Array(5);
  const float64Array5 = new Float64Array(5);
  let result = 0;
  let result2 = 0;
  let result3 = 0;
  let result4 = 0;
  let result5 = 0;
  for (let index = 0; index < value2; index++) {
    if ((index & 15) === 0) {
      const ratio = index / audioSampleRate / durationScale;
      for (; result + 2 < phrase.keys.length && ratio >= phrase.keys[result + 1][0];) {
        result++;
      }
      for (; result2 + 2 < phrase.tune.length && ratio >= phrase.tune[result2 + 1][0];) {
        result2++;
      }
      const key = phrase.keys[result];
      const key2 = phrase.keys[result + 1];
      const minValue = Math.min(1, Math.max(0, (ratio - key[0]) / (key2[0] - key[0])));
      const apply = value9 => key[value9] + (key2[value9] - key[value9]) * minValue;
      const value3 = phrase.tune[result2];
      const value4 = phrase.tune[result2 + 1];
      const minValue2 = Math.min(1, Math.max(0, (ratio - value3[0]) / (value4[0] - value3[0])));
      result3 = pitch * (value3[1] + (value4[1] - value3[1]) * minValue2) / audioSampleRate;
      result4 = apply(4);
      result5 = apply(5);
      for (let index2 = 0; index2 < 5; index2++) {
        const value5 = (index2 < 3 ? apply(index2 + 1) : upperFormants[index2 - 3]) * formantScale;
        float64Array5[index2] = -Math.exp(-2 * Math.PI * voiceBandwidths[index2] / audioSampleRate);
        float64Array4[index2] = 2 * Math.exp(-Math.PI * voiceBandwidths[index2] / audioSampleRate) * Math.cos(2 * Math.PI * value5 / audioSampleRate);
        float64Array3[index2] = 1 - float64Array4[index2] - float64Array5[index2];
      }
    }
    const value6 = result3 * (1 + .09 * (.3 + rasp) * onePoleFilter.tick(random.bi()) * 4);
    let result6 = onePoleFilter2.tick(sawOscillator.tick(value6) + rasp * .7 * sawOscillator2.tick(value6 * .5)) * result4 + random.bi() * result5 * .55;
    for (let index3 = 0; index3 < 5; index3++) {
      const value7 = float64Array3[index3] * result6 + float64Array4[index3] * float64Array[index3] + float64Array5[index3] * float64Array2[index3];
      float64Array2[index3] = float64Array[index3];
      float64Array[index3] = value7;
      result6 = value7;
    }
    float32Array[index] = result6;
  }
  filterSamples(float32Array, "hp", 150);
  const options2 = {
    ch: [float32Array],
    sr: audioSampleRate
  };
  normalizePeak(options2);
  if (phrase.spit) {
    const [spit, spit2, spit3, spit4, spit5] = phrase.spit;
    const value8 = sampleCount(spit2);
    const float32Array2 = new Float32Array(value8);
    for (let index4 = 0; index4 < value8; index4++) {
      float32Array2[index4] = random.bi() * Math.min(1, index4 / 40) * Math.pow(1 - index4 / value8, 1.3);
    }
    filterSamples(float32Array2, "hp", spit3 * Math.sqrt(formantScale));
    filterSamples(float32Array2, "lp", spit4);
    mixIntoBuffer(options2, normalizePeak({
      ch: [float32Array2],
      sr: audioSampleRate
    }), spit5, spit * durationScale);
  }
  return float32Array;
}
const synthesizeShouts = ({
  w: value = 0,
  n: value2 = 7,
  pitch: value3 = 165,
  high: value4 = .25,
  loose: value5 = .02,
  len: value6 = 1,
  rough: value7 = .45,
  drive: value8 = 2.6,
  space: wet = .35,
  t60 = .55,
  size = .9,
  thin: value9 = 0,
  grit: value10 = .5,
  push: value11 = 5
}, second) => {
  const chantPreset = chantPresets[value];
  const value12 = chantPreset.keys[chantPreset.keys.length - 1][0] * value6 + value5 * 2 + .04;
  const value13 = value2 > 2 ? stereoBuffer(sampleCount(value12)) : monoBuffer(sampleCount(value12));
  for (let index = 0; index < value2; index++) {
    const matches = second.f() < value4;
    const value14 = value3 * (matches ? second.range(1.45, 1.8) : second.range(.94, 1.3));
    const value15 = matches ? second.range(1.12, 1.22) : second.range(.95, 1.07);
    mixIntoBuffer(value13, {
      ch: [synthesizeChantVoice(chantPreset, value14, value15, value7 * second.range(.5, 1.3), value6 * second.range(.92, 1.1), second)]
    }, index === 0 ? 1 : second.range(.45, .9), index === 0 ? 0 : Math.abs(second.gauss()) * value5, value2 > 2 ? second.range(-.85, .85) : 0);
  }
  overdrive(normalizePeak(value13), value8, .1);
  filterBuffer(filterBuffer(value13, "hp", value9 ? 480 : 170), "peak", 2900, .6, 7);
  filterBuffer(value13, "lp", value9 ? 3600 : 9500, .7);
  compressBuffer(normalizePeak(value13), {
    over: -16,
    ratio: 3,
    attack: .004,
    release: .08
  });
  const value16 = wet > 0 ? applyRoom(value13, {
    t60,
    size,
    wet,
    damp: 4200,
    tail: t60 * .8,
    low: 260,
    pre: .009
  }) : value13;
  return normalizePeak(trimSilence(ageRecording(limitPeaks(normalizePeak(value16), value11), value10), -50));
};
const synthesizeBreath = ({
  a: value = 0,
  dur: value2 = .8
}, second) => {
  const value3 = stereoBuffer(sampleCount(value2));
  const value4 = value ? {
    keys: [[0, 620, 1300, 2500, 0, 0], [value2 * .12, 660, 1280, 2500, 0, 1], [value2 * .5, 560, 1080, 2350, 0, .5], [value2, 440, 900, 2200, 0, 0]],
    tune: [[0, 1], [value2, 1]]
  } : {
    keys: [[0, 420, 1500, 2600, 0, 0], [value2 * .55, 520, 1850, 2850, 0, .7], [value2 * .86, 600, 2050, 3e3, 0, 1], [value2, 560, 1900, 2900, 0, 0]],
    tune: [[0, 1], [value2, 1]]
  };
  for (let index = 0; index < 2; index++) {
    mixIntoBuffer({
      ch: [value3.ch[index]],
      sr: audioSampleRate
    }, {
      ch: [synthesizeChantVoice(value4, 100, 1.02, 0, 1, second)]
    }, 1);
  }
  filterBuffer(filterBuffer(value3, "hp", 260), "hi", 3e3, .7, 4);
  return normalizePeak(fadeEdges(applyRoom(value3, {
    t60: .7,
    size: 1.1,
    wet: .2,
    tail: .3,
    damp: 3500
  }), .01, .06));
};

export { chantById, chantIndex, synthesizeBreath, synthesizeChantVoice, synthesizeShouts }
