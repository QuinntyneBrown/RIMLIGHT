// Court and athlete sound recipes, cues and mixer events. See issues 082, 086.

import { OnePoleFilter, StateVariableFilter, applyRoom, audioSampleRate, decayMultiplier, fadeEdges, filterBuffer, filterSamples, mixIntoBuffer, monoBuffer, noiseBurst, normalizePeak, overdrive, sampleCount, sampleSine, sampleWave, softClip, stereoBuffer, synthesizePartials, trimSilence } from './synthesis.js'

const floorMaterials = ["asphalt", "wood", "tile", "rubber", "stone", "clay", "concrete", "metal", "terrazzo"];
const contactPartials = (...partials) => partials.map(([item, item2, item3]) => ({
  f: item,
  a: item2,
  t: item3
}));
const surfaceImpacts = {
  asphalt: {
    f: 92,
    t: .05,
    lo: 380,
    hi: 5200,
    st: .026,
    slap: .62,
    dust: .2,
    dlo: 2200,
    dhi: 8e3,
    dt: .05,
    ring: .8,
    modes: [],
    grip: .35
  },
  wood: {
    f: 84,
    t: .075,
    lo: 260,
    hi: 3600,
    st: .03,
    slap: .45,
    dust: .05,
    dlo: 1500,
    dhi: 5e3,
    dt: .03,
    ring: .6,
    modes: contactPartials([96, .5, .17], [151, .42, .13], [238, .34, .1], [391, .2, .07], [640, .1, .045]),
    grip: .4
  },
  tile: {
    f: 104,
    t: .042,
    lo: 700,
    hi: 9500,
    st: .022,
    slap: .8,
    dust: 0,
    dlo: 0,
    dhi: 0,
    dt: 0,
    ring: 1,
    modes: contactPartials([1240, .1, .05], [2350, .12, .04], [3720, .09, .03]),
    grip: 1
  },
  rubber: {
    f: 82,
    t: .055,
    lo: 280,
    hi: 3e3,
    st: .034,
    slap: .62,
    dust: 0,
    dlo: 0,
    dhi: 0,
    dt: 0,
    ring: .55,
    modes: contactPartials([132, .25, .07]),
    grip: .9
  },
  stone: {
    f: 98,
    t: .044,
    lo: 520,
    hi: 6800,
    st: .022,
    slap: .66,
    dust: .42,
    dlo: 2600,
    dhi: 10500,
    dt: .085,
    ring: .85,
    modes: contactPartials([1900, .05, .03]),
    grip: .45
  },
  clay: {
    f: 76,
    t: .055,
    lo: 260,
    hi: 3e3,
    st: .034,
    slap: .46,
    dust: .3,
    dlo: 1200,
    dhi: 4600,
    dt: .075,
    ring: .6,
    modes: [],
    grip: .25
  },
  concrete: {
    f: 96,
    t: .045,
    lo: 460,
    hi: 6500,
    st: .024,
    slap: .7,
    dust: .1,
    dlo: 2600,
    dhi: 7500,
    dt: .04,
    ring: .9,
    modes: contactPartials([1480, .05, .035]),
    grip: .6
  },
  metal: {
    f: 88,
    t: .06,
    lo: 420,
    hi: 7e3,
    st: .024,
    slap: .55,
    dust: 0,
    dlo: 0,
    dhi: 0,
    dt: 0,
    ring: .7,
    modes: contactPartials([118, .4, .3], [214, .34, .34], [347, .24, .26], [521, .17, .22], [874, .1, .16], [1390, .06, .11]),
    grip: .8
  },
  terrazzo: {
    f: 101,
    t: .043,
    lo: 620,
    hi: 8600,
    st: .022,
    slap: .76,
    dust: 0,
    dlo: 0,
    dhi: 0,
    dt: 0,
    ring: 1,
    modes: contactPartials([1650, .08, .045], [2900, .08, .035]),
    grip: 1
  }
};
const surfaceImpact = (floorId = 0) => surfaceImpacts[floorMaterials[floorId]];
const ballOvertones = (random, level) => {
  const value = random.range(.985, 1.02);
  return [{
    f: 946 * value,
    a: .3 * level,
    t: .13
  }, {
    f: 1522 * value,
    a: .14 * level,
    t: .085
  }, {
    f: 2046 * value,
    a: .08 * level,
    t: .06
  }];
};
const fallingPitch = (frequency, decay, bend, attack = .002) => {
  let result = 0;
  const value = decayMultiplier(decay * 3);
  let result2 = 1;
  return sampleWave(decay * 3.3, value2 => {
    result += frequency * (1 + bend * Math.exp(-value2 / .011)) / audioSampleRate;
    result2 *= value;
    return sampleSine(result) * result2 * Math.min(1, value2 / attack);
  });
};
const finishImpact = (buffer, thresholdDb = -56) => normalizePeak(trimSilence(buffer, thresholdDb));
const synthesizeBounce = ({
  floor: floorId = 0,
  v: velocity = .7
}, random) => {
  const value = surfaceImpact(floorId);
  const value2 = .35 + .65 * velocity;
  const value3 = monoBuffer(sampleCount(.36));
  mixIntoBuffer(value3, fallingPitch(value.f * random.range(.96, 1.04), value.t * (.85 + .3 * velocity), 1.1), .62);
  mixIntoBuffer(value3, fallingPitch(value.f * 3.1 * random.range(.96, 1.04), value.t * .55, .5, .001), .34);
  mixIntoBuffer(value3, noiseBurst(random, .09, value.st, value.lo, value.hi * value2, 7e-4), value.slap * (.75 + .8 * velocity));
  mixIntoBuffer(value3, synthesizePartials(.16, ballOvertones(random, value.ring * value2)), .95);
  if (value.modes.length) {
    mixIntoBuffer(value3, synthesizePartials(.36, value.modes.map(item => ({
      f: item.f * random.range(.98, 1.02),
      a: item.a * value2 * random.range(.8, 1.2),
      t: item.t
    }))), .8);
  }
  if (value.dust) {
    mixIntoBuffer(value3, noiseBurst(random, .16, value.dt, value.dlo, value.dhi, .003), value.dust * (.4 + .8 * velocity), .002);
  }
  overdrive(value3, 1.35, .04);
  return finishImpact(value3);
};
const synthesizeFootstep = ({
  floor: floorId = 0,
  v: velocity = .5
}, random) => {
  const value = surfaceImpact(floorId);
  const value2 = monoBuffer(sampleCount(.3));
  mixIntoBuffer(value2, fallingPitch(value.f * .95 * random.range(.9, 1.1), .028, .5, .004), .36);
  mixIntoBuffer(value2, noiseBurst(random, .06, .02, 320, 1700 + 2400 * velocity, .0025), .95);
  mixIntoBuffer(value2, noiseBurst(random, .09, .045, 1400, Math.min(6500, value.hi), .012), .16 + value.dust * .7, random.range(.012, .03));
  if (value.modes.length) {
    mixIntoBuffer(value2, synthesizePartials(.28, value.modes.map(item => ({
      ...item,
      f: item.f * random.range(.97, 1.03),
      t: item.t * .8
    }))), .35);
  }
  return finishImpact(value2, -50);
};
const synthesizeSqueak = ({
  floor: floorId = 0,
  v: velocity = .6
}, random) => {
  const value = surfaceImpact(floorId);
  const value2 = random.range(.07, .17) * (.7 + .5 * velocity);
  const value3 = sampleCount(value2 + .05);
  const value4 = monoBuffer(value3);
  const value5 = value4.ch[0];
  const value6 = random.range(980, 1500);
  const value7 = random.range(.08, .3) * (random.f() > .25 ? 1 : -1);
  const value8 = random.range(26, 55);
  const onePoleFilter = new OnePoleFilter(240);
  const onePoleFilter2 = new OnePoleFilter(900);
  const stateVariableFilter = new StateVariableFilter(random.range(2700, 3600), 2.2);
  let result = random.f();
  for (let index = 0; index < value3; index++) {
    const ratio = index / audioSampleRate;
    const ratio2 = ratio / value2;
    if (ratio2 >= 1) {
      break;
    }
    const value9 = Math.min(1, ratio / .006) * Math.min(1, (value2 - ratio) / .03);
    const value10 = value6 * (1 + value7 * Math.sin(Math.PI * Math.min(1, ratio2 * 1.15)) + .018 * sampleSine(ratio * value8) + onePoleFilter.tick(random.bi()) * .22);
    result += value10 / audioSampleRate;
    const value11 = .62 * sampleSine(result) + .5 * sampleSine(result * 2) + .42 * sampleSine(result * 3) + .2 * sampleSine(result * 4);
    value5[index] = (stateVariableFilter.band(value11 * (.75 + 1.6 * onePoleFilter2.tick(random.bi()))) + value11 * .18) * value9;
  }
  const value12 = noiseBurst(random, value2 + .06, value2 * .8, 1300, 6500, .012);
  filterSamples(value12.ch[0], "peak", 2600, 1.2, 5);
  const value13 = monoBuffer(sampleCount(value2 + .08));
  mixIntoBuffer(value13, normalizePeak(value4), value.grip);
  mixIntoBuffer(value13, normalizePeak(value12), .75 * (1 - value.grip) + .08);
  return finishImpact(fadeEdges(value13, .001, .02), -50);
};
const rimFrequencies = [175, 497, 953, 1541, 2260, 3104, 4066, 5150];
const rimPartials = (random, cutoff, decay) => rimFrequencies.flatMap((first, second) => {
  const value = random.range(.988, 1.012);
  const value2 = 1 / (1 + (first / cutoff) ** 2) * random.range(.55, 1) * (second ? 1 : .42);
  const value3 = decay * Math.pow(.82, second);
  return [{
    f: first * value,
    a: value2,
    t: value3
  }, {
    f: first * value * (.955 + .012 * second / 8),
    a: value2 * .7,
    t: value3 * .8
  }];
});
const scatterRattles = (random, duration, count, low, high) => {
  const value = monoBuffer(sampleCount(duration + .08));
  for (let index = 0; index < count; index++) {
    const value2 = Math.pow((index + random.f()) / count, 1.25);
    const value3 = low * Math.pow(high / low, random.f());
    mixIntoBuffer(value, synthesizePartials(.06, [{
      f: value3,
      a: 1,
      t: random.range(.012, .05)
    }, {
      f: value3 * random.range(1.3, 1.9),
      a: .6,
      t: .02
    }]), (1 - value2) ** 1.7 * random.range(.3, 1), value2 * duration);
  }
  return normalizePeak(value);
};
const synthesizeRim = ({
  v: velocity = .5
}, random) => {
  const value = monoBuffer(sampleCount(.95));
  mixIntoBuffer(value, normalizePeak(synthesizePartials(.95, rimPartials(random, 420 + 1900 * velocity, .45 + .35 * velocity))), .8);
  mixIntoBuffer(value, fallingPitch(118 * random.range(.94, 1.06), .055, .6), .24 + .3 * velocity);
  mixIntoBuffer(value, synthesizePartials(.14, ballOvertones(random, 1)), .26);
  mixIntoBuffer(value, noiseBurst(random, .04, .014, 900, 3200 + 5500 * velocity, 8e-4), .2 + .35 * velocity);
  if (velocity > .35) {
    mixIntoBuffer(value, scatterRattles(random, .2 + .25 * velocity, 9 + Math.round(16 * velocity), 1900, 6200), .05 + .13 * velocity, .02);
  }
  overdrive(value, 1.2 + .5 * velocity, .05);
  return finishImpact(value);
};
const synthesizeBoard = ({
  v: velocity = .5
}, random) => {
  const value = monoBuffer(sampleCount(.6));
  const value2 = random.range(.97, 1.03);
  mixIntoBuffer(value, synthesizePartials(.55, [{
    f: 71 * value2,
    a: .55,
    t: .26
  }, {
    f: 113 * value2,
    a: .7,
    t: .24
  }, {
    f: 187 * value2,
    a: .62,
    t: .19
  }, {
    f: 268 * value2,
    a: .55,
    t: .15
  }, {
    f: 431 * value2,
    a: .42,
    t: .11
  }, {
    f: 690 * value2,
    a: .26,
    t: .07
  }]), .5);
  mixIntoBuffer(value, noiseBurst(random, .06, .02, 420, 2400 + 4200 * velocity, 8e-4), .55 + .45 * velocity);
  mixIntoBuffer(value, synthesizePartials(.14, ballOvertones(random, 1)), .4);
  if (velocity > .4) {
    mixIntoBuffer(value, normalizePeak(synthesizePartials(.4, rimPartials(random, 900, .3))), .12 * velocity, .004);
  }
  mixIntoBuffer(value, scatterRattles(random, .22, 8 + Math.round(10 * velocity), 1200, 4200), .04 + .08 * velocity, .015);
  overdrive(value, 1.35, .04);
  return finishImpact(value);
};
const synthesizeSwish = ({
  v: velocity = .5
}, random) => {
  const value = .36 - .08 * velocity;
  const value2 = sampleCount(value);
  const value3 = monoBuffer(value2);
  const value4 = value3.ch[0];
  const stateVariableFilter = new StateVariableFilter(1500, .9);
  const stateVariableFilter2 = new StateVariableFilter(4200, 1.1);
  const value5 = .085 - .03 * velocity;
  for (let index = 0; index < value2; index++) {
    const ratio = index / audioSampleRate;
    if ((index & 31) === 0) {
      stateVariableFilter.set(1100 + 2600 * Math.min(1, ratio / .12), .9);
      stateVariableFilter2.set(3e3 + 3400 * Math.exp(-Math.max(0, ratio - value5) / .05), 1);
    }
    const value6 = random.bi();
    const value7 = Math.sin(Math.PI * Math.min(1, ratio / .075)) * .5 * (ratio < .075 ? 1 : 0);
    const value8 = ratio > value5 ? Math.min(1, (ratio - value5) / .006) * Math.exp(-(ratio - value5) / (.034 + .02 * (1 - velocity))) : 0;
    const value9 = .75 + (random.f() > .985 ? 1.5 : 0);
    value4[index] = stateVariableFilter.band(value6) * (value7 + value8 * .55) + stateVariableFilter2.band(value6) * value8 * .95 * value9;
  }
  mixIntoBuffer(value3, fallingPitch(150, .03, .2, .006), .1, value5);
  return finishImpact(filterBuffer(value3, "hp", 380));
};
const synthesizeChains = ({
  v: velocity = .5,
  n: count = 70
}, random) => {
  const value = .42 + .3 * velocity;
  const value2 = monoBuffer(sampleCount(value + .16));
  for (let index = 0; index < count; index++) {
    const value3 = Math.pow(random.f(), 1.6);
    const value4 = 2100 * Math.pow(4.2, random.f());
    const value5 = .02 + value3 * value;
    const value6 = (1 - value3) ** 1.3 * random.range(.25, 1) * (value3 < .12 ? .6 + value3 * 4 : 1);
    mixIntoBuffer(value2, synthesizePartials(.13, [{
      f: value4,
      a: 1,
      t: random.range(.02, .11)
    }, {
      f: value4 * random.range(1.35, 1.62),
      a: .7,
      t: random.range(.02, .08)
    }, {
      f: value4 * random.range(2.1, 2.6),
      a: .4,
      t: .03
    }]), value6, value5);
  }
  normalizePeak(value2);
  const value7 = noiseBurst(random, value, value * .7, 3800, 12500, .02);
  mixIntoBuffer(value2, normalizePeak(value7), .12, .03);
  mixIntoBuffer(value2, synthesizePartials(.2, [{
    f: 610,
    a: .4,
    t: .09
  }, {
    f: 1130,
    a: .35,
    t: .08
  }]), .35, .03);
  return finishImpact(filterBuffer(value2, "hp", 420), -50);
};
const borderMaterials = ["tilewall", "chainlink", "parapet", "railing", "mesh", "lowwall", "container", "stall", "ironglass", "windglass"];
const synthesizeBorder = ({
  kind = 0,
  v: velocity = .5
}, random) => {
  const borderMaterial = borderMaterials[kind];
  const value = monoBuffer(sampleCount(1.5));
  mixIntoBuffer(value, fallingPitch(96, .05, .8), .45);
  mixIntoBuffer(value, synthesizePartials(.14, ballOvertones(random, 1)), .3);
  mixIntoBuffer(value, noiseBurst(random, .05, .018, 500, 2500 + 3500 * velocity, 8e-4), .35);
  const value2 = .4 + .6 * velocity;
  switch (borderMaterial) {
    case "tilewall":
      mixIntoBuffer(value, noiseBurst(random, .05, .02, 1200, 9500), .5 * value2);
      mixIntoBuffer(value, synthesizePartials(.1, contactPartials([1320, .2, .05], [2480, .16, .04], [3900, .1, .03])), .8);
      break;
    case "chainlink":
    case "mesh":
      {
        const value3 = borderMaterial === "mesh" ? .5 : .85;
        mixIntoBuffer(value, scatterRattles(random, value3, borderMaterial === "mesh" ? 36 : 64, 1500, 7200), .55 * value2, .004);
        mixIntoBuffer(value, synthesizePartials(.8, contactPartials([148, .4, .4], [236, .3, .35], [402, .22, .3], [655, .12, .22])), .35);
        const value4 = noiseBurst(random, value3, value3 * .7, 2800, 9e3, .004);
        for (let index = 0; index < value4.ch[0].length; index++) {
          value4.ch[0][index] *= .55 + .45 * sampleSine(index / audioSampleRate * 13.5);
        }
        mixIntoBuffer(value, value4, .16 * value2);
        break;
      }
    case "railing":
    case "stall":
      mixIntoBuffer(value, synthesizePartials(.3, contactPartials([176, .8, .12], [298, .6, .1], [472, .42, .08], [810, .25, .05])), .8);
      if (borderMaterial === "stall") {
        mixIntoBuffer(value, scatterRattles(random, .32, 16, 620, 2600), .35 * value2, .03);
      }
      break;
    case "parapet":
    case "lowwall":
      mixIntoBuffer(value, fallingPitch(76, .06, .5), .3);
      if (borderMaterial === "parapet") {
        mixIntoBuffer(value, synthesizePartials(.5, contactPartials([228, .5, .24], [391, .42, .2], [760, .26, .14])), .7);
      } else {
        mixIntoBuffer(value, synthesizePartials(.12, contactPartials([286, .7, .05], [534, .5, .035], [905, .25, .025])), .9);
        mixIntoBuffer(value, noiseBurst(random, .3, .14, 1500, 5200, .01), .16 * value2, .03);
      }
      break;
    case "container":
      mixIntoBuffer(value, synthesizePartials(1.5, contactPartials([58, 1, 1.05], [87, .9, .95], [131, .75, .9], [178, .6, .8], [246, .46, .7], [352, .5, .55], [517, .42, .42], [803, .3, .3], [1290, .2, .2]).map(item => ({
        ...item,
        f: item.f * random.range(.97, 1.03)
      }))), .62 * value2);
      mixIntoBuffer(value, scatterRattles(random, .3, 14, 900, 3200), .24 * value2, .02);
      break;
    case "ironglass":
      {
        const value5 = random.range(.94, 1.06);
        mixIntoBuffer(value, synthesizePartials(.7, contactPartials([312, .5, .2], [787, .4, .3], [1421, .32, .34], [2350, .24, .28], [3512, .16, .2], [5230, .1, .13]).map(item => ({
          ...item,
          f: item.f * value5
        }))), .5);
        mixIntoBuffer(value, scatterRattles(random, .4, 22, 2300, 7800), .22 * value2, .012);
        break;
      }
    case "windglass":
      mixIntoBuffer(value, synthesizePartials(.5, contactPartials([84, .9, .22], [163, .75, .2], [277, .6, .16], [455, .45, .12], [1180, .22, .09])), .75);
      mixIntoBuffer(value, scatterRattles(random, .18, 7, 700, 2400), .14, .02);
      break;
  }
  overdrive(value, 1.35, .04);
  return finishImpact(value, -52);
};
const synthesizeWhoosh = ({
  dur: duration = .24,
  f0: startHz = 500,
  f1: endHz = 2600,
  f2: value = 900,
  at: value2 = .45,
  q: value3 = 1.3,
  sharp: value4 = 2,
  tone: value5 = 0
}, random) => {
  const value6 = sampleCount(duration);
  const value7 = monoBuffer(value6);
  const value8 = value7.ch[0];
  const stateVariableFilter = new StateVariableFilter(startHz, value3);
  const stateVariableFilter2 = new StateVariableFilter(startHz, value3 * 1.6);
  let result = 0;
  for (let index = 0; index < value6; index++) {
    const ratio = index / value6;
    const value9 = ratio < value2 ? startHz * Math.pow(endHz / startHz, ratio / value2) : endHz * Math.pow(value / endHz, (ratio - value2) / (1 - value2));
    if ((index & 15) === 0) {
      stateVariableFilter.set(value9, value3);
      stateVariableFilter2.set(value9 * 1.9, value3 * 1.5);
    }
    const value10 = ratio < value2 ? Math.pow(ratio / value2, value4) : Math.pow(1 - (ratio - value2) / (1 - value2), value4 * .8);
    const value11 = random.bi();
    result += value9 / audioSampleRate;
    value8[index] = (stateVariableFilter.band(value11) + .4 * stateVariableFilter2.band(value11) + value5 * .12 * sampleSine(result)) * value10;
  }
  return normalizePeak(fadeEdges(value7, .002, .004));
};
const synthesizePalms = ({
  v: velocity = .6,
  hands = 2
}, random) => {
  const value = monoBuffer(sampleCount(.26));
  for (let index = 0; index < hands; index++) {
    const value2 = index === 0 ? 0 : random.range(.006, .02);
    const value3 = noiseBurst(random, .07, .02 + .008 * velocity, 380, 2400 + 4200 * velocity, 6e-4);
    filterSamples(value3.ch[0], "peak", random.range(900, 1500), 1.1, 5);
    mixIntoBuffer(value, value3, index === 0 ? .9 : .65, value2);
  }
  mixIntoBuffer(value, fallingPitch(168 * random.range(.93, 1.07), .035, .5, .0015), .5);
  mixIntoBuffer(value, synthesizePartials(.14, ballOvertones(random, .6 + .5 * velocity)), .42);
  overdrive(value, 1.4, .04);
  return finishImpact(value);
};
const synthesizeSlap = ({
  v: velocity = .7
}, random) => {
  const value = monoBuffer(sampleCount(.3));
  const value2 = random.range(.92, 1.1);
  mixIntoBuffer(value, normalizePeak(noiseBurst(random, .05, .009 + .005 * velocity, 700, 6500 + 5e3 * velocity, 2e-4)), .9);
  mixIntoBuffer(value, synthesizePartials(.09, [{
    f: 610 * value2,
    a: .5,
    t: .03
  }, {
    f: 1240 * value2,
    a: .55,
    t: .026
  }, {
    f: 2180 * value2,
    a: .3,
    t: .018
  }]), .35 + .5 * velocity);
  mixIntoBuffer(value, normalizePeak(noiseBurst(random, .04, .012, 1500, 7500, 4e-4)), .4, random.range(.004, .011));
  mixIntoBuffer(value, fallingPitch(190 * value2, .028, .5, .001), .3);
  overdrive(value, 1.5, .04);
  return finishImpact(applyRoom(value, {
    t60: .3,
    size: .5,
    wet: .12,
    tail: .2
  }));
};
const synthesizeSnatch = (options2, random) => {
  const value = monoBuffer(sampleCount(.34));
  mixIntoBuffer(value, normalizePeak(noiseBurst(random, .04, .011, 900, 13e3, 2e-4)), .95);
  mixIntoBuffer(value, synthesizePartials(.1, [{
    f: 1730,
    a: .5,
    t: .045
  }, {
    f: 2890,
    a: .35,
    t: .03
  }]), .5);
  mixIntoBuffer(value, synthesizePalms({
    v: .8,
    hands: 1
  }, random), .6, .006);
  mixIntoBuffer(value, synthesizeWhoosh({
    dur: .2,
    f0: 900,
    f1: 5200,
    f2: 3e3,
    at: .5,
    q: 1.7
  }, random), .4, .02);
  return finishImpact(applyRoom(value, {
    t60: .35,
    size: .55,
    wet: .2,
    tail: .25
  }));
};
const synthesizeSwat = ({
  v: velocity = .7
}, random) => {
  const value = monoBuffer(sampleCount(.6));
  mixIntoBuffer(value, synthesizeWhoosh({
    dur: .09,
    f0: 500,
    f1: 3e3,
    f2: 2600,
    at: .9,
    q: 1
  }, random), .35);
  const value2 = .075;
  mixIntoBuffer(value, normalizePeak(noiseBurst(random, .12, .034, 420, 11e3, 3e-4)), 1, value2);
  mixIntoBuffer(value, normalizePeak(noiseBurst(random, .05, .02, 1100, 3600, 4e-4)), .7, value2 + .004);
  mixIntoBuffer(value, fallingPitch(104, .075, 1.4, .001), 1.1, value2);
  mixIntoBuffer(value, synthesizePartials(.2, ballOvertones(random, 1.3)), .75, value2);
  mixIntoBuffer(value, synthesizeWhoosh({
    dur: .34,
    f0: 2600,
    f1: 1900,
    f2: 420,
    at: .08,
    q: 1.2
  }, random), .32 * velocity, value2 + .02);
  overdrive(value, 1.8, .05);
  return finishImpact(applyRoom(value, {
    t60: .55,
    size: .8,
    wet: .22,
    tail: .4
  }));
};
const synthesizeShove = ({
  v: velocity = .6
}, random) => {
  const value = monoBuffer(sampleCount(.4));
  mixIntoBuffer(value, fallingPitch(82 * random.range(.95, 1.05), .07, .9, .003), .55);
  mixIntoBuffer(value, fallingPitch(205 * random.range(.95, 1.05), .045, .4, .002), .42);
  mixIntoBuffer(value, normalizePeak(noiseBurst(random, .12, .045, 190, 1300, .002)), .8);
  mixIntoBuffer(value, normalizePeak(noiseBurst(random, .16, .06, 1100, 4600, .012)), .16 + .12 * velocity, .004);
  mixIntoBuffer(value, normalizePeak(noiseBurst(random, .05, .016, 700, 3800, .001)), .45 + .3 * velocity, .012);
  overdrive(value, 1.7, .05);
  return finishImpact(value);
};
const synthesizeFall = ({
  floor: floorId = 0,
  v: velocity = .7
}, random) => {
  const value = surfaceImpact(floorId);
  const value2 = monoBuffer(sampleCount(.75));
  const apply = (x, y, z) => {
    mixIntoBuffer(value2, fallingPitch(y * random.range(.94, 1.06), .065, .6, .004), z * .5, x);
    mixIntoBuffer(value2, fallingPitch(y * 2.7 * random.range(.94, 1.06), .04, .4, .002), z * .4, x);
    mixIntoBuffer(value2, normalizePeak(noiseBurst(random, .1, .036, 200, 1500, .002)), z * .8, x);
    if (value.modes.length) {
      mixIntoBuffer(value2, synthesizePartials(.36, value.modes), z * .4, x);
    }
  };
  apply(0, 68, 1);
  apply(random.range(.075, .11), 88, .55 + .2 * velocity);
  mixIntoBuffer(value2, normalizePeak(noiseBurst(random, .05, .016, 700, 5200)), .55, random.range(.14, .19));
  mixIntoBuffer(value2, noiseBurst(random, .4, .2, Math.max(700, value.dlo * .6), 5200, .05), .09 + value.dust * .5, .05);
  overdrive(value2, 1.5, .05);
  return finishImpact(value2);
};
const synthesizeSlide = ({
  floor: floorId = 0,
  dur: duration = .5
}, random) => {
  const value = surfaceImpact(floorId);
  const value2 = sampleCount(duration);
  const value3 = monoBuffer(value2);
  const value4 = value3.ch[0];
  const stateVariableFilter = new StateVariableFilter(900, .8);
  const onePoleFilter = new OnePoleFilter(38);
  const minValue = Math.min(4200, value.hi);
  for (let index = 0; index < value2; index++) {
    const ratio = index / value2;
    if ((index & 31) === 0) {
      stateVariableFilter.set(minValue * (.75 - .45 * ratio), .8);
    }
    value4[index] = stateVariableFilter.band(random.bi()) * Math.min(1, ratio / .06) * Math.pow(1 - ratio, 1.3) * (.55 + 3.2 * Math.abs(onePoleFilter.tick(random.bi())));
  }
  return normalizePeak(fadeEdges(value3, .004, .02));
};
const synthesizeCloth = ({
  dur: duration = .16,
  v: velocity = .5
}, random) => {
  const value = monoBuffer(sampleCount(duration + .03));
  for (let index = 0; index < 3; index++) {
    mixIntoBuffer(value, noiseBurst(random, duration * .6, duration * .28, 420 + 200 * index, 2600 + 1800 * velocity, .008), random.range(.4, 1), index * duration * .25 * random.range(.7, 1.3));
  }
  filterSamples(value.ch[0], "peak", 950, .8, 4);
  return finishImpact(value, -46);
};
const synthesizeSlam = ({
  v: velocity = .7
}, random) => {
  const value = stereoBuffer(sampleCount(1.5));
  const value2 = monoBuffer(sampleCount(1.5));
  mixIntoBuffer(value2, normalizePeak(noiseBurst(random, .12, .034, 420, 8500, 4e-4)), .95);
  mixIntoBuffer(value2, fallingPitch(98, .09 + .04 * velocity, 1.6, .001), .9);
  mixIntoBuffer(value2, normalizePeak(synthesizePartials(1.3, rimPartials(random, 1300 + 2200 * velocity, .7 + .4 * velocity))), .95);
  mixIntoBuffer(value2, synthesizeBoard({
    v: .5 + .5 * velocity
  }, random), .6, .012);
  mixIntoBuffer(value2, synthesizePartials(.2, [{
    f: 236,
    a: .9,
    t: .09
  }, {
    f: 412,
    a: .7,
    t: .07
  }, {
    f: 1130,
    a: .4,
    t: .05
  }]), .55, .03);
  const value3 = .16 + .1 * velocity;
  mixIntoBuffer(value2, synthesizePartials(.2, [{
    f: 318,
    a: .8,
    t: .08
  }, {
    f: 655,
    a: .6,
    t: .06
  }, {
    f: 1810,
    a: .5,
    t: .045
  }]), .4, value3);
  mixIntoBuffer(value2, noiseBurst(random, .03, .01, 1500, 9e3), .3, value3);
  for (let index = 0; index < 5; index++) {
    mixIntoBuffer(value2, scatterRattles(random, .09, 7, 1300, 5200), .2 * velocity * Math.pow(.66, index), value3 + .05 + index * .105);
  }
  overdrive(value2, 1.7 + .6 * velocity, .06);
  normalizePeak(value2);
  mixIntoBuffer(value, value2, .9);
  if (velocity > .45) {
    let result = 0;
    const value4 = .7 + .6 * velocity;
    const value5 = sampleWave(value4, value6 => {
      result += (30 + 84 * Math.exp(-value6 / .13)) / audioSampleRate;
      return softClip(sampleSine(result) * 1.7) * Math.min(1, value6 / .003) * Math.pow(1 - value6 / value4, 1.6);
    });
    mixIntoBuffer(value, value5, .6 * velocity);
  }
  return finishImpact(applyRoom(value, {
    t60: .8,
    size: 1,
    wet: .12,
    tail: .5,
    damp: 4200
  }), -50);
};
const debrisFragment = (random, low, high) => {
  const value = low * Math.pow(high / low, random.f());
  const value2 = random.range(.03, .12);
  return synthesizePartials(value2 * 1.6, [{
    f: value,
    a: 1,
    t: value2
  }, {
    f: value * random.range(1.42, 1.66),
    a: .7,
    t: value2 * .7
  }, {
    f: value * random.range(2.3, 2.9),
    a: .35,
    t: value2 * .4
  }]);
};
const synthesizeCrack = ({
  wood = 0
}, random) => {
  const value = stereoBuffer(sampleCount(1.3));
  const value2 = monoBuffer(sampleCount(1.3));
  mixIntoBuffer(value2, normalizePeak(noiseBurst(random, .05, wood ? .014 : .007, wood ? 500 : 2100, wood ? 6500 : 15e3, 2e-4)), 1);
  mixIntoBuffer(value2, fallingPitch(wood ? 128 : 176, .07, 1.2, .001), .7);
  const value3 = wood ? 13 : 30;
  for (let index = 0; index < value3; index++) {
    const ratio = (index + random.f()) / value3;
    const value4 = .012 + (wood ? .55 : .7) * Math.pow(ratio, 2.1);
    const value5 = Math.pow(1 - ratio, 1.2) * random.range(.35, 1);
    mixIntoBuffer(value2, wood ? noiseBurst(random, .03, random.range(.003, .009), 420, 3200 + 3400 * random.f(), 2e-4) : debrisFragment(random, 2300, 8800), (wood ? .8 : .5) * value5, value4);
  }
  mixIntoBuffer(value2, wood ? synthesizePartials(.4, [{
    f: 208,
    a: .9,
    t: .14
  }, {
    f: 366,
    a: .6,
    t: .1
  }, {
    f: 655,
    a: .4,
    t: .06
  }]) : synthesizePartials(1.1, [{
    f: 612,
    a: .3,
    t: .5
  }, {
    f: 1187,
    a: .26,
    t: .42
  }, {
    f: 2041,
    a: .2,
    t: .3
  }, {
    f: 3310,
    a: .14,
    t: .2
  }]), .5, .004);
  overdrive(value2, 1.5, .03);
  mixIntoBuffer(value, normalizePeak(value2), .9);
  return finishImpact(applyRoom(value, {
    t60: .9,
    size: 1.1,
    wet: .16,
    tail: .5,
    damp: 6500
  }), -52);
};
const synthesizeShatter = ({
  wood = 0
}, random) => {
  const value = stereoBuffer(sampleCount(3));
  const value2 = monoBuffer(sampleCount(.8));
  mixIntoBuffer(value2, normalizePeak(noiseBurst(random, .3, wood ? .05 : .075, wood ? 260 : 1500, wood ? 6e3 : 15e3, 4e-4)), 1);
  mixIntoBuffer(value2, fallingPitch(84, .16, 1.7, .001), .9);
  mixIntoBuffer(value2, fallingPitch(wood ? 142 : 214, .08, 1, .001), .6);
  overdrive(value2, 1.8, .05);
  mixIntoBuffer(value, normalizePeak(value2), .85);
  const apply = (value3, value4, value5, value6, value7, value8) => {
    for (let index = 0; index < value3; index++) {
      const value9 = Math.pow((index + random.f()) / value3, 1.7);
      const value10 = random.range(.15, .85);
      const value11 = value8 * Math.pow(1 - value9, .9) * random.range(.25, 1);
      const value12 = wood ? synthesizePartials(.12, [{
        f: value6 * Math.pow(value7 / value6, random.f()),
        a: 1,
        t: random.range(.03, .07)
      }, {
        f: value7 * random.range(1, 1.7),
        a: .4,
        t: .02
      }]) : debrisFragment(random, value6, value7);
      const value13 = sampleCount(value4 + value9 * value5);
      const values = value12.ch[0];
      const [values2, ch] = value.ch;
      for (let index2 = 0; index2 < values.length && value13 + index2 < values2.length; index2++) {
        values2[value13 + index2] += values[index2] * value11 * (1 - value10);
        ch[value13 + index2] += values[index2] * value11 * value10;
      }
    }
  };
  apply(wood ? 14 : 60, .01, .5, wood ? 240 : 2200, wood ? 900 : 9500, .5);
  apply(wood ? 26 : 130, .66, .75, wood ? 170 : 1700, wood ? 720 : 8200, wood ? .9 : .62);
  apply(wood ? 10 : 46, 1.15, 1.25, wood ? 210 : 2600, wood ? 800 : 10500, .28);
  for (const item of value.ch) {
    overdrive({
      ch: [item],
      sr: audioSampleRate
    }, 1.2, .02);
  }
  return finishImpact(applyRoom(value, {
    t60: 1.3,
    size: 1.4,
    wet: .2,
    tail: .9,
    damp: 7e3
  }), -54);
};
const synthesizeClang = (options2, random) => {
  const value = monoBuffer(sampleCount(1.4));
  mixIntoBuffer(value, synthesizeRim({
    v: 1
  }, random), 1);
  mixIntoBuffer(value, normalizePeak(synthesizePartials(1.3, rimPartials(random, 3200, .95))), .45, .006);
  mixIntoBuffer(value, synthesizeBoard({
    v: .7
  }, random), .4, .03);
  for (let index = 0; index < 7; index++) {
    mixIntoBuffer(value, scatterRattles(random, .08, 6, 1500, 6e3), .18 * Math.pow(.74, index), .12 + index * .09);
  }
  return finishImpact(value, -50);
};

export { borderMaterials, floorMaterials, synthesizeBoard, synthesizeBorder, synthesizeBounce, synthesizeChains, synthesizeClang, synthesizeCloth, synthesizeCrack, synthesizeFall, synthesizeFootstep, synthesizePalms, synthesizeRim, synthesizeShatter, synthesizeShove, synthesizeSlam, synthesizeSlap, synthesizeSlide, synthesizeSnatch, synthesizeSqueak, synthesizeSwat, synthesizeSwish, synthesizeWhoosh }
