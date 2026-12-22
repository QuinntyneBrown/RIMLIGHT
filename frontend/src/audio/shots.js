// Court and athlete sound recipes, cues and mixer events. See issues 082, 086.

import { OnePoleFilter, PinkNoise, SawOscillator, SmoothNoise, StateVariableFilter, applyRoom, audioSampleRate, fadeEdges, filterBuffer, mixIntoBuffer, monoBuffer, noiseBurst, normalizePeak, sampleCount, sampleSine, sampleWave, softClip, stereoBuffer, synthesizePartials, trimSilence } from './synthesis.js'
import { addWind, synthesizeBirdCall, synthesizeChirp, synthesizeCrackle } from './ambience.js'
import { synthesizeDrip } from './percussion.js'
import { synthesizeReaction } from './crowd.js'

const gullCall = random => {
  const value = monoBuffer(sampleCount(2.6));
  const values = value.ch[0];
  const value2 = 2 + random.int(5);
  const value3 = random.range(760, 980);
  let result = 0;
  for (let index = 0; index < value2; index++) {
    const value4 = index === 0 && random.f() > .4;
    const value5 = value4 ? random.range(.5, .75) : random.range(.16, .26);
    const value6 = sampleCount(result);
    const value7 = sampleCount(value5);
    const stateVariableFilter = new StateVariableFilter(1900, 3);
    const stateVariableFilter2 = new StateVariableFilter(3400, 4);
    const onePoleFilter = new OnePoleFilter(210);
    const sawOscillator = new SawOscillator(random.f());
    for (let index2 = 0; index2 < value7 && value6 + index2 < values.length; index2++) {
      const ratio = index2 / value7;
      const value8 = value3 * (.82 + .52 * Math.sin(Math.PI * Math.pow(ratio, .6)) - .1 * ratio) * (1 + onePoleFilter.tick(random.bi()) * .35);
      const value9 = sawOscillator.tick(value8 / audioSampleRate);
      values[value6 + index2] += (.25 * value9 + stateVariableFilter.band(value9) + .6 * stateVariableFilter2.band(value9)) * Math.pow(Math.sin(Math.PI * Math.pow(ratio, .7)), .9) * (1 - .07 * index);
    }
    result += value5 + random.range(.05, .12);
  }
  return normalizePeak(trimSilence(applyRoom(filterBuffer(value, "hp", 500), {
    t60: 1.2,
    size: 1.8,
    wet: .35,
    tail: .8,
    damp: 4200
  }), -46));
};
const rollingNoise = (random, intensity2) => {
  const value = stereoBuffer(sampleCount(1.2 + 1.4 * intensity2));
  const length = value.ch[0].length;
  for (const item of value.ch) {
    const pinkNoise = new PinkNoise(random);
    const stateVariableFilter = new StateVariableFilter(5e3, .6);
    const onePoleFilter = new OnePoleFilter(260 - 130 * intensity2);
    for (let index = 0; index < length; index++) {
      const ratio = index / audioSampleRate;
      if ((index & 31) === 0) {
        stateVariableFilter.set(850 + (5e3 + 1600 * intensity2) * Math.exp(-ratio / (.09 + .09 * intensity2)), .6);
      }
      const value2 = stateVariableFilter.tick(pinkNoise.tick() + .35 * random.bi());
      item[index] = (value2 - onePoleFilter.tick(value2)) * Math.min(1, ratio / .004) * (Math.exp(-ratio / (.035 + .035 * intensity2)) + .42 * Math.exp(-ratio / (.15 + .22 * intensity2)));
    }
  }
  let result = 0;
  mixIntoBuffer(value, sampleWave(.4, value4 => {
    result += (88 + 130 * Math.exp(-value4 / .05)) / audioSampleRate;
    return sampleSine(result) * Math.exp(-value4 / .075) * Math.min(1, value4 / .006);
  }), .12 + .4 * intensity2, .018);
  for (let index2 = 0; index2 < 34 + 130 * intensity2; index2++) {
    const value3 = .05 - Math.log(1 - .97 * random.f()) * (.2 + .24 * intensity2);
    mixIntoBuffer(value, synthesizeChirp(random, 480, 2700), .2 * random.range(.2, 1) * Math.exp(-value3 / .8), value3, random.range(-.9, .9));
  }
  return value;
};
const bellStrike = (frequency, random) => {
  const items = [];
  for (const [item, item2, item3] of [[.5, .25, 4.4], [1, .6, 3.6], [1.2, .6, 2.7], [1.5, .22, 1.9], [2, 1, 2.2], [2.51, .28, 1.2], [3.01, .4, .55], [4.1, .3, .34], [5.43, .2, .2], [6.8, .12, .12]]) {
    items.push({
      f: frequency * item,
      a: item2 * .6,
      t: item3
    }, {
      f: frequency * item * random.range(1.0015, 1.003),
      a: item2 * .4,
      t: item3 * .9
    });
  }
  return synthesizePartials(4.2, items);
};
const hornBlast = (random, frequency, duration, cutoff) => {
  const sawOscillator = new SawOscillator(random.f());
  const sawOscillator2 = new SawOscillator(random.f());
  const stateVariableFilter = new StateVariableFilter(1100, .9);
  const onePoleFilter = new OnePoleFilter(cutoff);
  const value = monoBuffer(sampleCount(duration + .06));
  const values = value.ch[0];
  for (let index = 0; index < values.length; index++) {
    const ratio = index / audioSampleRate;
    const value2 = Math.min(1, ratio / .018) * Math.min(1, Math.max(0, (duration - ratio) / .03));
    values[index] = onePoleFilter.tick(stateVariableFilter.band(softClip((sawOscillator.tick(frequency / audioSampleRate) + sawOscillator2.tick(frequency * 1.26 / audioSampleRate)) * 1.6))) * value2;
  }
  return normalizePeak(value);
};
const passingDoppler = (time, closestTime, speed, distance) => {
  const value = (time - closestTime) * speed;
  const distance2 = Math.hypot(value, distance);
  return [distance / distance2, 1 - value / distance2 * speed * .0029];
};
// Keep all 33 ambient one-shot recipes in insertion order because the shot dispatcher resolves p.id by indexing Object.keys, with train at index 1.
const courtOneShotRecipes = {
  drip: (first, second) => synthesizeDrip({
    f: second.range(420, 900),
    up: 1.3,
    dec: .14,
    space: 1.9
  }, second),
  *train(first, random) {
    const stereoMix = stereoBuffer(sampleCount(12.4));
    const levelAtTime = value3 => {
      const value4 = -58 + 17 * (value3 - .5);
      const value5 = value4 - 15.4 * 5;
      const value6 = value4 < 0 ? -value4 : Math.max(0, value5);
      return 1 / (1 + Math.pow(value6 / 13, 1.7)) * Math.min(1, value3 / .6) * Math.min(1, (12.4 - value3) / .9);
    };
    for (const [item, item2] of stereoMix.ch.entries()) {
      yield;
      const pinkNoise = new PinkNoise(random);
      const stateVariableFilter = new StateVariableFilter(95, .8);
      const stateVariableFilter2 = new StateVariableFilter(420, .6);
      const stateVariableFilter3 = new StateVariableFilter(2600, .7);
      const smoothNoise = new SmoothNoise(random, 2.2);
      let result = 1;
      let result2 = 0;
      for (let index = 0; index < item2.length; index++) {
        if ((index & 63) === 0) {
          result = .75 + .35 * smoothNoise.tick(64);
          result2 = Math.sqrt(levelAtTime(Math.max(0, index / audioSampleRate - (item ? .09 : 0))));
        }
        const value = pinkNoise.tick();
        item2[index] = (stateVariableFilter.band(value) * 3.4 + stateVariableFilter2.band(value) * 1.1 * result + stateVariableFilter3.band(value) * .22 * result) * result2;
      }
    }
    yield;
    for (const [item3, item4, item5] of [[-22, .3, -.7], [0, 1, 0], [22, .3, .7]]) {
      for (let index2 = 0; index2 < 5; index2++) {
        for (const item6 of [1.1, 3.3, 12.1, 14.3]) {
          const value2 = .5 + (58 + item3 + index2 * 15.4 + item6) / 17;
          if (!(value2 > 12.4 - .6)) {
            mixIntoBuffer(stereoMix, synthesizePartials(.3, [{
              f: 96,
              a: 1,
              t: .14
            }, {
              f: 213,
              a: .8,
              t: .12
            }, {
              f: 467,
              a: .5,
              t: .1
            }, {
              f: 1180,
              a: .25,
              t: .06
            }, {
              f: 2650,
              a: .12,
              t: .04
            }]), .42 * item4 * random.range(.8, 1.15), value2, item5);
            mixIntoBuffer(stereoMix, noiseBurst(random, .05, .02, 600, 6e3), .22 * item4, value2, item5);
          }
        }
      }
    }
    yield;
    const lowerSquealFilter = new StateVariableFilter(3100, 40);
    const noiseSmoother = new OnePoleFilter(6);
    const upperSquealFilter = new StateVariableFilter(4300, 46);
    const wheelSqueal = monoBuffer(stereoMix.ch[0].length);
    for (let index3 = 0; index3 < wheelSqueal.ch[0].length; index3++) {
      const ratio = index3 / audioSampleRate;
      wheelSqueal.ch[0][index3] = (lowerSquealFilter.band(random.bi()) + .6 * upperSquealFilter.band(random.bi())) * Math.abs(noiseSmoother.tick(random.bi())) * 26 * Math.exp(-((ratio - 7) ** 2) / 2.4);
    }
    mixIntoBuffer(stereoMix, wheelSqueal, .35, 0, .3);
    for (const item7 of stereoMix.ch) {
      for (let index4 = 0; index4 < item7.length; index4++) {
        item7[index4] = softClip(item7[index4] * .8);
      }
    }
    yield;
    return normalizePeak(fadeEdges(applyRoom(stereoMix, {
      t60: 1.5,
      size: 1.6,
      wet: .2,
      tail: .8,
      damp: 3e3
    }), .05, .6));
  },
  carhorn: (first, second) => {
    const value = monoBuffer(sampleCount(1.1));
    const value2 = second.range(330, 440);
    mixIntoBuffer(value, hornBlast(second, value2, second.range(.12, .2), 1100), 1);
    if (second.f() > .4) {
      mixIntoBuffer(value, hornBlast(second, value2, second.range(.3, .6), 1100), 1, .27);
    }
    return normalizePeak(trimSilence(applyRoom(value, {
      t60: 2.2,
      size: 1.8,
      wet: .6,
      tail: 1.4,
      damp: 1500
    }), -48));
  },
  carhorns: (first, second) => {
    const value = stereoBuffer(sampleCount(3.2));
    for (let index = 0; index < 26; index++) {
      const value2 = Math.abs(second.gauss()) * .4;
      const value3 = second.range(290, 480);
      const value4 = 1 + second.int(4);
      const value5 = second.range(-1, 1);
      const value6 = second.range(.2, .8);
      for (let index2 = 0, index3 = value2; index2 < value4 && index3 < 2.2; index2++) {
        const value7 = index2 === value4 - 1 ? second.range(.3, .9) : second.range(.09, .16);
        mixIntoBuffer(value, hornBlast(second, value3, value7, second.range(1300, 3600)), value6, index3, value5);
        index3 += value7 + second.range(.05, .1);
      }
    }
    return normalizePeak(trimSilence(fadeEdges(applyRoom(value, {
      t60: 1.8,
      size: 1.9,
      wet: .25,
      tail: 1,
      damp: 2400
    }), .004, .3), -48));
  },
  gull: (first, second) => gullCall(second),
  *coaster(first, random) {
    const stereoMix = stereoBuffer(sampleCount(5.2));
    stereoMix.ch.forEach((values, index2) => {
      const pinkNoise = new PinkNoise(random);
      const stateVariableFilter = new StateVariableFilter(300, .8);
      for (let index3 = 0; index3 < values.length; index3++) {
        const value = index3 / audioSampleRate - (index2 ? .03 : 0);
        const value2 = value < 1.6 ? .12 * Math.max(0, value / 1.6) : Math.exp(-((value - 2.7) ** 2) / 1.3);
        if ((index3 & 63) === 0) {
          stateVariableFilter.set(180 + 620 * value2, .8);
        }
        values[index3] = stateVariableFilter.tick(pinkNoise.tick()) * value2 * (1 + .5 * sampleSine(value * (9 + 6 * value2)));
      }
    });
    for (let index = 0; index < 14; index++) {
      mixIntoBuffer(stereoMix, synthesizePartials(.05, [{
        f: 700,
        a: 1,
        t: .025
      }, {
        f: 1500,
        a: .5,
        t: .02
      }]), .08, index * .11, -.2);
    }
    yield;
    mixIntoBuffer(stereoMix, yield* synthesizeReaction({
      kind: 4,
      n: 12,
      pitch: 1.35,
      dur: 1.9,
      v: .9
    }, random), .4, 1.7);
    yield;
    return normalizePeak(fadeEdges(applyRoom(filterBuffer(stereoMix, "lp", 2600), {
      t60: 1.6,
      size: 1.9,
      wet: .5,
      tail: 1.2,
      damp: 1800
    }), .1, .5));
  },
  bird: ({
    kind: value = 1
  }, second) => applyRoom(synthesizeBirdCall(second, value), {
    t60: 1.4,
    size: 1.6,
    wet: .45,
    tail: .9,
    damp: 5e3
  }),
  drums: ({
    step: value = .123
  }, second) => {
    const value2 = monoBuffer(sampleCount(value * 32 + .4));
    const text = "....x.......X.......x.......X.x.";
    const text2 = "x..x..x.x..x.x..x..x..x.x.xx.x..";
    const text3 = "x.xxx.xxx.xxx.xxx.xxx.xxx.xxxxxx";
    for (let index = 0; index < 32; index++) {
      if (text[index] !== ".") {
        mixIntoBuffer(value2, synthesizePartials(.5, [{
          f: text[index] === "X" ? 54 : 63,
          a: .8,
          t: .4
        }, {
          f: 108,
          a: .5,
          t: .16
        }, {
          f: 215,
          a: .25,
          t: .09
        }]), text[index] === "X" ? 1 : .65, index * value);
      }
      if (text2[index] !== ".") {
        mixIntoBuffer(value2, normalizePeak(noiseBurst(second, .08, .035, 320, 1700)), .5, index * value);
      }
      if (text3[index] !== ".") {
        mixIntoBuffer(value2, normalizePeak(noiseBurst(second, .05, .02, 900, 3200)), index % 4 === 0 ? .3 : .16, index * value + second.range(0, .004));
      }
    }
    return normalizePeak(fadeEdges(applyRoom(filterBuffer(value2, "lp", 2e3, .6), {
      t60: 2.4,
      size: 1.9,
      wet: .7,
      tail: 1.8,
      damp: 1100
    }), .01, .8));
  },
  truck: (first, second) => {
    const value = stereoBuffer(sampleCount(9));
    const sawOscillator = new SawOscillator();
    const pinkNoise = new PinkNoise(second);
    const stateVariableFilter = new StateVariableFilter(700, .6);
    const stateVariableFilter2 = new StateVariableFilter(180, .9);
    for (let index = 0; index < value.ch[0].length; index++) {
      const ratio = index / audioSampleRate;
      const [value2, value3] = passingDoppler(ratio, 4.4, 23, 34);
      const value4 = Math.pow(value2, 1.35);
      const value5 = ratio / 9 * Math.PI * .5;
      const value6 = pinkNoise.tick();
      const value7 = (stateVariableFilter.band(value6) * .9 + stateVariableFilter2.tick(sawOscillator.tick(58 * value3 / audioSampleRate) * .5 + value6 * .8) * .9) * value4;
      value.ch[0][index] = value7 * Math.cos(value5);
      value.ch[1][index] = value7 * Math.sin(value5);
    }
    return normalizePeak(fadeEdges(filterBuffer(value, "lp", 2400), 1.2, 1.5));
  },
  groan: (first, second) => {
    const value = second.range(1.8, 2.9);
    const value2 = monoBuffer(sampleCount(value));
    const values = value2.ch[0];
    const value3 = second.range(64, 110);
    const smoothNoise = new SmoothNoise(second, 3.2);
    const smoothNoise2 = new SmoothNoise(second, 7);
    const stateVariableFilter = new StateVariableFilter(value3 * 5.2, 9);
    const stateVariableFilter2 = new StateVariableFilter(value3 * 8.7, 12);
    const stateVariableFilter3 = new StateVariableFilter(value3 * 13.1, 14);
    const sawOscillator = new SawOscillator();
    for (let index = 0; index < values.length; index++) {
      const ratio = index / values.length;
      const value4 = .5 + .5 * smoothNoise2.tick();
      const value5 = sawOscillator.tick(value3 * (1 + .22 * smoothNoise.tick() + .25 * ratio) / audioSampleRate) * value4;
      values[index] = (.3 * value5 + stateVariableFilter.band(value5) + .8 * stateVariableFilter2.band(value5) + .5 * stateVariableFilter3.band(value5)) * Math.pow(Math.sin(Math.PI * Math.pow(ratio, .75)), 1.2);
    }
    return normalizePeak(applyRoom(filterBuffer(value2, "lp", 2200), {
      t60: 2.6,
      size: 1.9,
      wet: .7,
      tail: 1.8,
      damp: 1800
    }));
  },
  shiphorn: ({
    f: value = 69
  }, second) => {
    const value2 = monoBuffer(sampleCount(3.4));
    const values = value2.ch[0];
    const sawOscillator = new SawOscillator(second.f());
    const sawOscillator2 = new SawOscillator(second.f());
    const sawOscillator3 = new SawOscillator(second.f());
    const stateVariableFilter = new StateVariableFilter(260, .9);
    for (let index = 0; index < values.length; index++) {
      const ratio = index / audioSampleRate;
      const value3 = Math.min(1, ratio / .35) * Math.min(1, Math.max(0, (3.4 - ratio) / .7));
      const value4 = value * (.985 + .015 * Math.min(1, ratio / .4));
      if ((index & 63) === 0) {
        stateVariableFilter.set(180 + 420 * value3, .9);
      }
      values[index] = stateVariableFilter.tick(softClip((sawOscillator.tick(value4 / audioSampleRate) + sawOscillator2.tick(value4 * 1.003 / audioSampleRate) + .6 * sawOscillator3.tick(value4 * 1.5 / audioSampleRate)) * .9)) * value3;
    }
    return normalizePeak(fadeEdges(applyRoom(value2, {
      t60: 3.4,
      size: 2,
      wet: .7,
      tail: 2.6,
      damp: 900
    }), .02, .8));
  },
  *scooter({
    dir: direction = 1
  }, random) {
    const stereoMix = stereoBuffer(sampleCount(9));
    const engineOscillator = new SawOscillator();
    const lowerResonance = new StateVariableFilter(420, 2.2);
    const upperResonance = new StateVariableFilter(1250, 2.6);
    const outputLowPass = new OnePoleFilter(2600);
    const pinkNoise = new PinkNoise(random);
    const waypoints = [[1.6, 72], [1.7, 38], [1.9, 29], [4.2, 24.3], [8.5, 22.75], [20, 22.7], [29, 22.2], [34.5, 20.6], [36, 17.4], [38.6, 11.9]];
    const segmentLengths = waypoints.slice(1).map((item, index2) => Math.hypot(item[0] - waypoints[index2][0], item[1] - waypoints[index2][1]));
    const pathLength = segmentLengths.reduce((first, second) => first + second, 0);
    const reverseStartDistance = pathLength - segmentLengths[segmentLengths.length - 1];
    const distanceToFourthPoint = segmentLengths[0] + segmentLengths[1] + segmentLengths[2];
    let smoothedDistance = 60;
    let previousDistance = 0;
    let engineHz = 80;
    let distanceGain = 0;
    let leftGain = 0;
    let rightGain = 0;
    for (let index = 0; index < stereoMix.ch[0].length; index++) {
      if ((index & 63) === 0) {
        const ratio = index / audioSampleRate;
        const value = direction > 0 ? (2.6 + ratio) * 7.5 : reverseStartDistance - ratio * 7.5;
        let result = 0;
        let minValue = Math.min(Math.max(value, 0), pathLength - .01);
        for (; minValue > segmentLengths[result];) {
          minValue -= segmentLengths[result++];
        }
        const value2 = waypoints[result][0] + (waypoints[result + 1][0] - waypoints[result][0]) * minValue / segmentLengths[result];
        const value3 = waypoints[result][1] + (waypoints[result + 1][1] - waypoints[result][1]) * minValue / segmentLengths[result];
        const distance = Math.hypot(value2, value3);
        const value4 = index ? (distance - previousDistance) / (64 / audioSampleRate) : 0;
        previousDistance = distance;
        smoothedDistance += (distance - smoothedDistance) * .02;
        engineHz = 92 * (1 - .28 * Math.exp(-(((value - distanceToFourthPoint) * direction + 3) ** 2) / 60)) * (1 - value4 * .0029);
        distanceGain = Math.pow(23 / smoothedDistance, 1.7) * (.5 + .5 * Math.min(1, Math.max(0, value2 - 1.7) / 5));
        const value5 = Math.min(1, value2 / 26) * .9;
        leftGain = Math.cos((value5 + 1) * Math.PI / 4) * distanceGain;
        rightGain = Math.sin((value5 + 1) * Math.PI / 4) * distanceGain;
      }
      const value6 = softClip(engineOscillator.tick(engineHz / audioSampleRate) * 2.2) + .3 * pinkNoise.tick();
      const value7 = outputLowPass.tick(lowerResonance.band(value6) + .55 * upperResonance.band(value6));
      stereoMix.ch[0][index] = value7 * leftGain;
      stereoMix.ch[1][index] = value7 * rightGain;
    }
    yield;
    return normalizePeak(fadeEdges(applyRoom(stereoMix, {
      t60: 1,
      size: 1.3,
      wet: .35,
      tail: .6,
      damp: 3e3
    }), .7, .7));
  },
  tick: (first, second) => {
    const value = monoBuffer(sampleCount(.8));
    for (let index = 0, index2 = 0; index < 1 + second.int(3); index++, index2 += second.range(.12, .26)) {
      mixIntoBuffer(value, synthesizePartials(.2, [{
        f: second.range(1400, 2100),
        a: 1,
        t: .05
      }, {
        f: second.range(3e3, 4100),
        a: .6,
        t: .04
      }]), second.range(.4, 1), index2);
    }
    return normalizePeak(trimSilence(applyRoom(value, {
      t60: 2.4,
      size: 1.9,
      wet: .6,
      tail: 1.4
    }), -46));
  },
  gust: (first, second) => {
    const value = stereoBuffer(sampleCount(4.5));
    addWind(value, second, .7, 260, 2400, .3, .12);
    for (const item of value.ch) {
      for (let index = 0; index < item.length; index++) {
        item[index] *= Math.sin(Math.PI * index / item.length) ** 1.6;
      }
    }
    return normalizePeak(value);
  },
  mist: (first, second) => {
    const value = stereoBuffer(sampleCount(4.4));
    for (const item of value.ch) {
      const smoothNoise = new SmoothNoise(second, 9);
      const stateVariableFilter = new StateVariableFilter(5600, .6);
      for (let index = 0; index < item.length; index++) {
        const ratio = index / audioSampleRate;
        const value2 = Math.min(1, ratio / .14) * (ratio < 2.4 ? 1 - .14 * ratio : .66 * Math.exp(-(ratio - 2.4) / .5));
        item[index] = stateVariableFilter.band(second.bi()) * value2 * (.8 + .25 * smoothNoise.tick());
      }
    }
    mixIntoBuffer(value, synthesizePartials(.12, [{
      f: 1850,
      a: 1,
      t: .04
    }, {
      f: 3240,
      a: .6,
      t: .03
    }]), .22, .004);
    return normalizePeak(trimSilence(filterBuffer(filterBuffer(value, "hp", 2600), "lp", 11e3), -50));
  },
  reverse: ({
    f: value = 1240,
    step: value2 = .17
  }, second) => {
    const value3 = monoBuffer(sampleCount(value2 * 14.5));
    for (let index = 0; index < 4; index++) {
      mixIntoBuffer(value3, fadeEdges(sampleWave(value2 * 1.9, value4 => softClip(1.8 * sampleSine(value4 * value)) + .15 * sampleSine(value4 * value * 2.98)), .004, .012), 1, index * value2 * 4);
    }
    mixIntoBuffer(value3, noiseBurst(second, value2 * 14, value2 * 60, 120, 420, .3), .5);
    return normalizePeak(trimSilence(applyRoom(filterBuffer(value3, "lp", 2300), {
      t60: 2.2,
      size: 1.9,
      wet: .5,
      tail: 1.4,
      damp: 1900
    }), -48));
  },
  ride: (first, second) => normalizePeak(trimSilence(applyRoom(rollingNoise(second, .22), {
    t60: 1.6,
    size: 1.5,
    wet: .4,
    tail: .9,
    damp: 4600
  }), -48)),
  *bucket(first, random) {
    const stereoMix = stereoBuffer(sampleCount(3.7));
    const impact = monoBuffer(sampleCount(.5));
    const impactSamples = impact.ch[0];
    const oscillator = new SawOscillator();
    const lowerResonance = new StateVariableFilter(640, 16);
    const upperResonance = new StateVariableFilter(1390, 20);
    const pitchVariation = new SmoothNoise(random, 9);
    for (let index = 0; index < impactSamples.length; index++) {
      const ratio = index / impactSamples.length;
      const value = oscillator.tick((150 - 60 * ratio) * (1 + .2 * pitchVariation.tick()) / audioSampleRate);
      impactSamples[index] = (lowerResonance.band(value) + .7 * upperResonance.band(value)) * Math.sin(Math.PI * ratio) ** 2;
    }
    mixIntoBuffer(stereoMix, normalizePeak(impact), .15, .01);
    for (const item of stereoMix.ch) {
      const stateVariableFilter = new StateVariableFilter(3e3, .8);
      const value2 = sampleCount(.42);
      const value3 = sampleCount(.54);
      for (let index2 = 0; index2 < value3; index2++) {
        const ratio2 = index2 / value3;
        if ((index2 & 31) === 0) {
          stateVariableFilter.set(3600 - 2100 * ratio2, .8);
        }
        item[value2 + index2] += stateVariableFilter.band(random.bi()) * (.25 * Math.min(1, ratio2 * 9) + .6 * ratio2 * ratio2) * Math.min(1, (1 - ratio2) * 30) * .5;
      }
    }
    yield;
    mixIntoBuffer(stereoMix, rollingNoise(random, 1), 1, .95);
    yield;
    return normalizePeak(trimSilence(applyRoom(stereoMix, {
      t60: 1.7,
      size: 1.5,
      wet: .3,
      tail: 1,
      damp: 5200
    }), -50));
  },
  *flock({
    kind: flockVariant = 0
  }, random) {
    const [birdCount, wingbeatsPerSecond, lowCutHz, highCutHz, decaySeconds] = [[17, 10.5, 420, 3400, .6], [15, 15, 1e3, 5600, .5], [8, 5.4, 240, 1700, 1.1]][flockVariant];
    const stereoMix = stereoBuffer(sampleCount(3.4));
    const wingbeatBuffers = Array.from({
      length: 12
    }, () => normalizePeak(noiseBurst(random, .42 / wingbeatsPerSecond, .3 / wingbeatsPerSecond, lowCutHz * random.range(.8, 1.25), highCutHz * random.range(.8, 1.2), .09 / wingbeatsPerSecond)));
    for (let index = 0; index < birdCount; index++) {
      const value = random.f() * .35;
      const ratio = 1 / (wingbeatsPerSecond * random.range(.86, 1.14));
      const value2 = random.range(-.9, .9);
      const value3 = random.range(.35, 1);
      const value4 = decaySeconds * random.range(.7, 1.3);
      for (let index2 = value; index2 - value < value4 * 3.5; index2 += ratio * random.range(.94, 1.06)) {
        mixIntoBuffer(stereoMix, wingbeatBuffers[random.int(12)], value3 * Math.exp(-(index2 - value) / value4) * random.range(.75, 1), index2, value2);
      }
    }
    if (flockVariant === 1) {
      for (let index3 = 0; index3 < 7; index3++) {
        mixIntoBuffer(stereoMix, synthesizeBirdCall(random, 0), .5 * random.range(.4, 1), .08 + random.f() * 1.2, random.range(-.8, .8));
      }
    }
    yield;
    if (flockVariant === 2) {
      for (let index4 = 0; index4 < 6; index4++) {
        mixIntoBuffer(stereoMix, gullCall(random), 1.1 * random.range(.4, 1), .1 + random.f() * 1.6, random.range(-.9, .9));
        yield;
      }
    }
    return normalizePeak(trimSilence(applyRoom(stereoMix, {
      t60: .9,
      size: 1.5,
      wet: .2,
      tail: .6,
      damp: 4200
    }), -46));
  },
  striker: ({
    f: value = 1320
  }, second) => {
    const value2 = monoBuffer(sampleCount(2.67));
    for (let index = .02; index < .67 - .01;) {
      const ratio = index / .67;
      mixIntoBuffer(value2, synthesizePartials(.03, [{
        f: 640 + 900 * ratio,
        a: 1,
        t: .013
      }, {
        f: 2150 + 1600 * ratio,
        a: .6,
        t: .009
      }]), .11 * second.range(.6, 1) * (.5 + .5 * ratio), index);
      index += 1 / (74 - 36 * ratio);
    }
    mixIntoBuffer(value2, synthesizePartials(2, [{
      f: value * .5,
      a: .2,
      t: 1.1
    }, {
      f: value,
      a: .6,
      t: 1.7
    }, {
      f: value * 1.003,
      a: .4,
      t: 1.5
    }, {
      f: value * 2.01,
      a: .5,
      t: 1.1
    }, {
      f: value * 2.76,
      a: .36,
      t: .7
    }, {
      f: value * 3.99,
      a: .24,
      t: .45
    }, {
      f: value * 5.4,
      a: .2,
      t: .25
    }]), .8, .67);
    mixIntoBuffer(value2, noiseBurst(second, .02, .006, 2600, 13e3, 1e-4), .4, .67);
    return normalizePeak(trimSilence(applyRoom(value2, {
      t60: 1.1,
      size: 1.6,
      wet: .25,
      tail: .6,
      damp: 5e3
    }), -50));
  },
  rocket: (first, second) => {
    const value = stereoBuffer(sampleCount(2.4));
    const value2 = monoBuffer(sampleCount(.8));
    let result = 0;
    mixIntoBuffer(value2, sampleWave(.6, value4 => {
      result += (44 + 46 * Math.exp(-value4 / .05)) / audioSampleRate;
      return sampleSine(result) * Math.exp(-value4 / .12) * Math.min(1, value4 / .004);
    }), .8);
    mixIntoBuffer(value2, normalizePeak(noiseBurst(second, .7, .34, 70, 420, .003)), .9);
    mixIntoBuffer(value2, normalizePeak(noiseBurst(second, .12, .05, 500, 3e3, 8e-4)), .3);
    mixIntoBuffer(value, value2, 1, .16);
    mixIntoBuffer(value, filterBuffer(value2, "lp", 420), .4, .49, -.5);
    for (let index = 0; index < 70; index++) {
      const value3 = .34 + 1.5 * second.f() ** 1.3;
      mixIntoBuffer(value, noiseBurst(second, .012, .004, 1800, 7500, 2e-4), 1.1 * second.range(.2, 1) * (1.9 - value3), value3, second.range(-.7, .7));
    }
    return normalizePeak(trimSilence(applyRoom(value, {
      t60: 1.6,
      size: 1.9,
      wet: .35,
      tail: 1,
      damp: 1800
    }), -48));
  },
  *snow(first, random) {
    const stereoMix = stereoBuffer(sampleCount(2.6));
    for (const item of stereoMix.ch) {
      const pinkNoise = new PinkNoise(random);
      const stateVariableFilter = new StateVariableFilter(2e3, .5);
      const smoothNoise = new SmoothNoise(random, 6);
      for (let index = 0; index < item.length; index++) {
        const ratio = index / audioSampleRate;
        const value = Math.min(1, ratio / .28) ** 1.5 * Math.exp(-Math.max(0, ratio - .28) / .4);
        if ((index & 63) === 0) {
          stateVariableFilter.set(1200 + 2300 * value, .5);
        }
        item[index] = stateVariableFilter.band(pinkNoise.tick() + .3 * random.bi()) * value * (.75 + .35 * smoothNoise.tick()) * .55;
      }
      yield;
    }
    for (let index2 = 0; index2 < 15; index2++) {
      mixIntoBuffer(stereoMix, normalizePeak(noiseBurst(random, .34, random.range(.12, .26), 50, random.range(170, 420), .014)), .55 * random.range(.35, 1), .28 + .95 * random.f() ** 1.4, random.range(-.9, .9));
    }
    return normalizePeak(trimSilence(applyRoom(stereoMix, {
      t60: 1.4,
      size: 1.6,
      wet: .25,
      tail: .8,
      damp: 2600
    }), -48));
  },
  buoy: ({
    f: value = 554
  }, second) => {
    const value2 = monoBuffer(sampleCount(4.6));
    const values = value2.ch[0];
    for (const [item, item2] of [[0, 1], [.42, .34]]) {
      mixIntoBuffer(value2, bellStrike(value, second), item2, item);
      mixIntoBuffer(value2, noiseBurst(second, .03, .01, 1700, 9e3, 2e-4), .9 * item2, item);
    }
    for (let index = 0; index < values.length; index++) {
      values[index] *= .85 + .15 * sampleSine(index / audioSampleRate * .8);
    }
    return normalizePeak(trimSilence(applyRoom(value2, {
      t60: 2.6,
      size: 1.9,
      wet: .55,
      tail: 1.6,
      damp: 2600
    }), -50));
  },
  thunder: (first, second) => {
    const value = stereoBuffer(sampleCount(5.4));
    const items = Array.from({
      length: 9
    }, (first2, second2) => ({
      at: second2 ? .22 + 2.9 * second.f() ** 1.2 : .01,
      a: second.range(.03, .11),
      d: second.range(.32, .9)
    })).map((item, index) => ({
      ...item,
      g: index ? second.range(.25, .75) * Math.exp(-item.at / 2) : 1.2
    }));
    value.ch.forEach((values, index) => {
      const pinkNoise = new PinkNoise(second);
      const stateVariableFilter = new StateVariableFilter(120, .7);
      const smoothNoise = new SmoothNoise(second, 5);
      const onePoleFilter = new OnePoleFilter(40);
      const onePoleFilter2 = new OnePoleFilter(60);
      let result = 0;
      for (let index2 = 0; index2 < values.length; index2++) {
        if ((index2 & 63) === 0) {
          const value2 = index2 / audioSampleRate - index * .011;
          result = 0;
          for (const item of items) {
            if (value2 > item.at) {
              result += item.g * Math.min(1, (value2 - item.at) / item.a) * Math.exp(-(value2 - item.at) / item.d);
            }
          }
          stateVariableFilter.set(90 + 420 * Math.min(1.2, result) * Math.exp(-value2 / 1.9), .7);
        }
        const value3 = stateVariableFilter.tick(pinkNoise.tick());
        values[index2] = (value3 - onePoleFilter.tick(value3)) * onePoleFilter2.tick(result) * (.7 + .4 * smoothNoise.tick());
      }
    });
    return normalizePeak(fadeEdges(trimSilence(value, -48), .004, .6));
  },
  wok: (first, second) => {
    const value = stereoBuffer(sampleCount(2.1));
    const value2 = monoBuffer(sampleCount(1.2));
    const values = value2.ch[0];
    const pinkNoise = new PinkNoise(second);
    const stateVariableFilter = new StateVariableFilter(400, .8);
    const smoothNoise = new SmoothNoise(second, 17);
    const value3 = second.range(.96, 1.05);
    for (let index = 0; index < values.length; index++) {
      const ratio = index / audioSampleRate;
      const value4 = Math.min(1, ratio / .05) * Math.exp(-ratio / .3);
      if ((index & 63) === 0) {
        stateVariableFilter.set(240 + 1500 * value4, .8);
      }
      values[index] = stateVariableFilter.tick(pinkNoise.tick()) * value4 * (.7 + .5 * smoothNoise.tick());
    }
    mixIntoBuffer(value, normalizePeak(value2), 1);
    for (const [item, item2] of [[.11, .2], [.27, .3], [.37, .14]]) {
      mixIntoBuffer(value, synthesizePartials(.4, [{
        f: 870 * value3,
        a: 1,
        t: .16
      }, {
        f: 1490 * value3,
        a: .7,
        t: .12
      }, {
        f: 2630 * value3,
        a: .5,
        t: .08
      }, {
        f: 4200 * value3,
        a: .3,
        t: .05
      }]), item2, item, .2);
    }
    synthesizeCrackle(value, second, .6, .1, 1.7, -.1);
    return normalizePeak(trimSilence(applyRoom(value, {
      t60: .7,
      size: 1.2,
      wet: .2,
      tail: .5,
      damp: 4200
    }), -48));
  },
  plop: (first, second) => {
    const value = stereoBuffer(sampleCount(1.6));
    mixIntoBuffer(value, synthesizeDrip({
      f: second.range(210, 280),
      up: 1.5,
      dec: .36,
      space: 0
    }, second), 1);
    for (let index = 0; index < 9; index++) {
      mixIntoBuffer(value, synthesizeChirp(second, 420, 1500), .4 * second.range(.2, 1), .1 + second.f() ** 1.5 * .8, second.range(-.4, .4));
    }
    return normalizePeak(trimSilence(applyRoom(value, {
      t60: 2.1,
      size: 1.8,
      wet: .6,
      tail: 1.3,
      damp: 4200
    }), -48));
  },
  vinyl: (first, second) => {
    const value = monoBuffer(sampleCount(.9));
    const value2 = value.ch[0];
    let result = 0;
    mixIntoBuffer(value, sampleWave(.5, value4 => {
      result += (70 + 100 * Math.exp(-value4 / .045)) / audioSampleRate;
      return sampleSine(result) * Math.exp(-value4 / .1) * Math.min(1, value4 / .008);
    }), .9);
    mixIntoBuffer(value, normalizePeak(noiseBurst(second, .26, .14, 170, 950, .012)), .55, .004);
    const sawOscillator = new SawOscillator();
    const stateVariableFilter = new StateVariableFilter(980, 7);
    const stateVariableFilter2 = new StateVariableFilter(1850, 9);
    for (const [item, item2, item3, item4] of [[.05, 420, .075, .5], [.15, 560, .1, .7], [.3, 380, .06, .3]]) {
      for (let index = 0, index2 = sampleCount(item3); index < index2; index++) {
        const ratio = index / index2;
        const value3 = sawOscillator.tick(item2 * (1 + .5 * ratio) / audioSampleRate);
        value2[sampleCount(item) + index] += (stateVariableFilter.band(value3) + .6 * stateVariableFilter2.band(value3)) * Math.sin(Math.PI * ratio) ** 1.5 * item4 * .6;
      }
    }
    return normalizePeak(trimSilence(applyRoom(value, {
      t60: .6,
      size: 1.4,
      wet: .2,
      tail: .4,
      damp: 3600
    }), -48));
  },
  kite: (first, second) => {
    const value = stereoBuffer(sampleCount(1.9));
    mixIntoBuffer(value, noiseBurst(second, .02, .006, 1500, 12e3, 1e-4), .8);
    let result = 0;
    mixIntoBuffer(value, sampleWave(.4, value2 => {
      result += (230 + 940 * Math.exp(-value2 / .05)) / audioSampleRate;
      return (sampleSine(result) + .4 * sampleSine(result * 2) + .2 * sampleSine(result * 3)) * Math.exp(-value2 / .075) * Math.min(1, value2 / .001);
    }), .6);
    for (let index = .12; index < 1.8; index += (1 + .12 * second.bi()) / (21 - 7 * index)) {
      mixIntoBuffer(value, normalizePeak(noiseBurst(second, .045, .022, 700, 5e3, .005)), .9 * Math.exp(-index / .7) * second.range(.6, 1), index, Math.min(.8, index * .5));
    }
    return normalizePeak(trimSilence(applyRoom(value, {
      t60: .9,
      size: 1.7,
      wet: .25,
      tail: .6,
      damp: 4600
    }), -48));
  },
  honk: (first, second) => normalizePeak(trimSilence(applyRoom(hornBlast(second, second.range(310, 460), second.range(.1, .17), 2700), {
    t60: 1.3,
    size: 1.9,
    wet: .35,
    tail: .8,
    damp: 2400
  }), -48)),
  *swarm(first, random) {
    const stereoMix = stereoBuffer(sampleCount(2.4));
    for (let index = 0; index < 22; index++) {
      const value = monoBuffer(stereoMix.ch[0].length);
      const values = value.ch[0];
      const sawOscillator = new SawOscillator(random.f());
      const stateVariableFilter = new StateVariableFilter(random.range(500, 1700), 1.1);
      const value2 = random.range(148, 232);
      const value3 = random.range(.45, 1);
      const value4 = random.range(.22, .5);
      for (let index2 = 0; index2 < values.length; index2++) {
        const ratio = index2 / audioSampleRate;
        values[index2] = stateVariableFilter.band(sawOscillator.tick(value2 * (1 + value4 * Math.exp(-(((ratio - value3) / .4) ** 2))) / audioSampleRate)) * Math.sin(Math.PI * index2 / values.length) ** 1.4;
      }
      mixIntoBuffer(stereoMix, value, .12, 0, random.range(-.95, .95));
      yield;
    }
    return normalizePeak(fadeEdges(filterBuffer(stereoMix, "lp", 3200), .05, .3));
  },
  *jet(first, random) {
    const stereoMix = stereoBuffer(sampleCount(2.4));
    for (const item of stereoMix.ch) {
      const pinkNoise = new PinkNoise(random);
      const stateVariableFilter = new StateVariableFilter(2400, .7);
      const onePoleFilter = new OnePoleFilter(420);
      for (let index = 0; index < item.length; index++) {
        const ratio = index / audioSampleRate;
        const value = Math.min(1, ratio / .26) * (1 - Math.min(1, Math.max(0, (ratio - 1.05) / .7)));
        const value2 = value * value * (3 - 2 * value) * (1 + .22 * sampleSine(ratio * 3.34));
        if ((index & 63) === 0) {
          stateVariableFilter.set(1300 + 2300 * value2, .7);
        }
        const value3 = stateVariableFilter.band(pinkNoise.tick() + .45 * random.bi());
        item[index] = (value3 - onePoleFilter.tick(value3)) * value2 * .7;
      }
      yield;
    }
    for (let index2 = 0; index2 < 90; index2++) {
      const value4 = .3 + 1.7 * random.f();
      mixIntoBuffer(stereoMix, noiseBurst(random, .012, .004, 1600, 8e3, 3e-4), .6 * random.range(.2, 1) * Math.min(1, 2.2 - value4), value4, random.range(-.6, .6));
    }
    return normalizePeak(trimSilence(applyRoom(stereoMix, {
      t60: 1.7,
      size: 1.5,
      wet: .3,
      tail: .9,
      damp: 5200
    }), -48));
  },
  *wave(first, random) {
    const stereoMix = stereoBuffer(sampleCount(3));
    for (const item of stereoMix.ch) {
      const pinkNoise = new PinkNoise(random);
      const stateVariableFilter = new StateVariableFilter(900, .6);
      const smoothNoise = new SmoothNoise(random, 7);
      for (let index = 0; index < item.length; index++) {
        const ratio = index / audioSampleRate;
        const value = Math.min(1, ratio / .24) ** 1.5 * Math.exp(-Math.max(0, ratio - .24) / .26);
        const value2 = Math.exp(-(((ratio - 1.4) / .4) ** 2));
        if ((index & 63) === 0) {
          stateVariableFilter.set(420 + 3e3 * value + 2400 * value2, .6);
        }
        item[index] = stateVariableFilter.tick(pinkNoise.tick() + .2 * random.bi() * value2) * (2.2 * value + 1.5 * value2) * (.8 + .3 * smoothNoise.tick());
      }
      yield;
    }
    let phaseCycles = 0;
    mixIntoBuffer(stereoMix, sampleWave(.5, value4 => {
      phaseCycles += (50 + 62 * Math.exp(-value4 / .06)) / audioSampleRate;
      return sampleSine(phaseCycles) * Math.exp(-value4 / .12) * Math.min(1, value4 / .012);
    }), .4, .02);
    for (let index2 = 0; index2 < 90; index2++) {
      const value3 = 1 + 1.2 * random.f();
      mixIntoBuffer(stereoMix, noiseBurst(random, .02, .007, 700, 4600, 4e-4), 1.2 * random.range(.2, 1) * Math.min(1, 2.3 - value3), value3, random.range(-.9, .9));
    }
    return normalizePeak(trimSilence(applyRoom(stereoMix, {
      t60: .8,
      size: 1.7,
      wet: .2,
      tail: .6,
      damp: 4200
    }), -48));
  },
  chips: (first, second) => {
    const value = stereoBuffer(sampleCount(.9));
    mixIntoBuffer(value, normalizePeak(noiseBurst(second, .24, .08, 2400, 8500, .02)), .5);
    for (let index = 0; index < 17; index++) {
      const value2 = .02 + .6 * second.f() ** 1.4;
      const value3 = second.range(2200, 4900);
      mixIntoBuffer(value, synthesizePartials(.16, [{
        f: value3,
        a: 1,
        t: .034
      }, {
        f: value3 * 1.53,
        a: .5,
        t: .022
      }, {
        f: value3 * 2.27,
        a: .3,
        t: .014
      }]), .5 * second.range(.2, 1) * (1 - value2), value2, second.range(-.7, .7));
    }
    return normalizePeak(trimSilence(applyRoom(value, {
      t60: 1.3,
      size: 1.5,
      wet: .25,
      tail: .7,
      damp: 6e3
    }), -50));
  }
};
const oneShotIds = Object.keys(courtOneShotRecipes);
const synthesizeCourtShot = (parameters, random) => courtOneShotRecipes[oneShotIds[parameters.id]](parameters, random);

export { oneShotIds, synthesizeCourtShot }
