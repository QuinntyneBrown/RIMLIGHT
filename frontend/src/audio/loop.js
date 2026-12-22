// More effect generators and job dispatch. See issues 082.

import { PinkNoise, SmoothNoise, SoundRandom, ageRecording, applyRoom, audioSampleRate, compressBuffer, fadeEdges, filterBuffer, filterSamples, limitPeaks, mixIntoBuffer, normalizeLoudness, normalizePeak, overdrive, sampleCount, sampleSine, stereoBuffer, transposeBuffer } from './synthesis.js'
import { renderInstrumentNotes } from './instruments.js'
import { drumRecipes } from './turntable.js'

const recordPreRollSeconds = .35;
function addRecordDust(buffer, dust, random) {
  const length = buffer.ch[0].length;
  for (const item of buffer.ch) {
    const pinkNoise = new PinkNoise(random);
    const float32Array = new Float32Array(length);
    for (let index = 0; index < length; index++) {
      float32Array[index] = pinkNoise.tick();
    }
    filterSamples(float32Array, "hp", 900);
    for (let index2 = 0; index2 < length; index2++) {
      item[index2] += float32Array[index2] * .02 * dust;
    }
  }
  for (let index3 = 0; index3 < length / audioSampleRate * 9; index3++) {
    const value = random.int(length - 60);
    const value2 = Math.pow(random.f(), 4) * .22 * dust * (random.f() > .5 ? 1 : -1);
    const value3 = random.f();
    const value4 = Math.exp(-1 / (2 + random.int(9)));
    for (let index4 = 0, index5 = value2; index4 < 60; index4++, index5 *= value4) {
      buffer.ch[0][value + index4] += index5 * (1 - value3 * .8) * random.f();
      buffer.ch[1][value + index4] += index5 * (.2 + value3 * .8) * random.f();
    }
  }
}
function addRecordWobble(buffer, wobble, random) {
  const length = buffer.ch[0].length;
  const ratio = length / audioSampleRate;
  const items = [1, 2, 3].map(item => Math.max(1, Math.round(.55 * item * ratio)));
  const items2 = [1, .5, .3];
  const items3 = items.map(() => random.f());
  const smoothNoise = new SmoothNoise(random, 8);
  const value = Math.ceil(length / 64) + 1;
  const float32Array = new Float32Array(value);
  let ratio2 = -1 / 0;
  for (let index = 0; index < value; index++) {
    const minValue = Math.min(length, index * 64);
    let result = smoothNoise.tick(64) * .055 * Math.min(1, minValue / 2400, (length - minValue) / 2400);
    for (let index2 = 0; index2 < 3; index2++) {
      result += items2[index2] * sampleSine(items[index2] * minValue / length + items3[index2]);
    }
    float32Array[index] = result * .0011 * wobble * audioSampleRate;
    ratio2 = Math.max(ratio2, float32Array[index]);
  }
  buffer.ch = buffer.ch.map(item => {
    const float32Array2 = new Float32Array(length);
    for (let index3 = 0; index3 < length; index3++) {
      const value2 = index3 >> 6;
      const ratio3 = (index3 & 63) / 64;
      let result2 = index3 + float32Array[value2] + (float32Array[value2 + 1] - float32Array[value2]) * ratio3 - ratio2;
      if (result2 < 0) {
        result2 += length;
      }
      const minValue2 = Math.min(length - 1, result2 | 0);
      const value3 = item[minValue2 + 1 === length ? 0 : minValue2 + 1];
      float32Array2[index3] = item[minValue2] + (value3 - item[minValue2]) * (result2 - minValue2);
    }
    return float32Array2;
  });
  return buffer;
}
// Cache tones seeded by instrument name, cycle three independently seeded variants per kit part and use the take seed for gain and timing variation, wobble and dust.
function* renderRecordLoop(take, seed) {
  const {
    p: settings
  } = take;
  const speedRatio = Math.pow(2, take.speed / 12);
  const loopFrames = sampleCount(take.dur * speedRatio);
  const random = new SoundRandom(seed);
  const toneCache = new Map();
  let mix = stereoBuffer(loopFrames + sampleCount(1.5));
  for (const [item, item2] of take.band.entries()) {
    for (const note of item2.notes) {
      const items = note.notes.map(item4 => item4 - take.speed);
      const value = note.dur * speedRatio;
      const text = `${item2.use}|${JSON.stringify(item2.p)}|${items}|${value.toFixed(3)}|${note.v}|${note.from}`;
      let result = toneCache.get(text);
      if (!result) {
        result = yield* renderInstrumentNotes(item2.use, items, value, note.v, note.from === undefined ? undefined : note.from - take.speed, item2.p, item2.use);
        toneCache.set(text, result);
      }
      mixIntoBuffer(mix, result, Math.pow(10, item2.db / 20) * Math.pow(note.v, .7) * random.range(.9, 1.05), note.at * speedRatio + random.f() * (item2.p.human ?? (item ? .007 : 0)), item2.pan);
      yield;
    }
  }
  normalizePeak(mix, .8);
  for (const item3 of take.kit) {
    const items2 = [0, 1, 2].map(item4 => drumRecipes[item3.use](item3.p, new SoundRandom(`${item3.use}${item4}`)));
    item3.hits.forEach((item4, index2) => mixIntoBuffer(mix, items2[index2 % 3], Math.pow(10, item3.db / 20) * item4.v * random.range(.8, 1), item4.at * speedRatio + random.f() * .006, item3.pan));
    yield;
  }
  normalizePeak(mix, .8);
  if (settings.room) {
    mix = applyRoom(mix, {
      t60: settings.t60 ?? 1.1,
      size: settings.size ?? 1.2,
      damp: settings.damp ?? 3600,
      wet: settings.room,
      tail: .1,
      low: 220,
      pre: .014
    });
  }
  yield;
  const prerollFrames = sampleCount(recordPreRollSeconds);
  const wrappedLoop = stereoBuffer(prerollFrames + loopFrames);
  mix.ch.forEach((values, index2) => {
    for (let index3 = 0; index3 < values.length; index3++) {
      wrappedLoop.ch[index2][prerollFrames + index3 % loopFrames] += values[index3];
    }
    wrappedLoop.ch[index2].copyWithin(0, loopFrames, loopFrames + prerollFrames);
  });
  mix = wrappedLoop;
  overdrive(normalizePeak(mix), settings.drive ?? 1.7, .1);
  if (settings.wobble !== 0) {
    const options2 = {
      ch: mix.ch.map(values => values.slice(prerollFrames)),
      sr: audioSampleRate
    };
    addRecordWobble(options2, settings.wobble ?? 1, random);
    mix.ch.forEach((target, index2) => {
      target.set(options2.ch[index2], prerollFrames);
      target.copyWithin(0, loopFrames, loopFrames + prerollFrames);
    });
  }
  yield;
  filterBuffer(filterBuffer(mix, "hp", (settings.hp ?? 130) / speedRatio), "hp", (settings.hp ?? 130) * .7 / speedRatio);
  filterBuffer(mix, "peak", (settings.mid ?? 700) / speedRatio, .7, settings.nose ?? 3);
  compressBuffer(normalizePeak(mix), {
    over: settings.over ?? -20,
    ratio: settings.ratio ?? 4,
    attack: .006,
    release: settings.release ?? .12
  });
  limitPeaks(normalizePeak(mix), settings.push ?? 6);
  yield;
  mix.ch = mix.ch.map(values => values.slice(prerollFrames));
  transposeBuffer(mix, take.speed);
  const [leftSamples, rightSamples] = mix.ch;
  const halfWidth = (settings.wide ?? .5) / 2;
  for (let index = 0; index < leftSamples.length; index++) {
    const ratio = (leftSamples[index] + rightSamples[index]) / 2;
    const value2 = (leftSamples[index] - rightSamples[index]) * halfWidth;
    leftSamples[index] = ratio + value2;
    rightSamples[index] = ratio - value2;
  }
  if (settings.dust !== 0) {
    addRecordDust(normalizePeak(mix), settings.dust ?? 3, random);
  }
  filterBuffer(filterBuffer(mix, "lp", settings.lp ?? 6500, .8), "lp", (settings.lp ?? 6500) * 1.3, .6);
  ageRecording(normalizePeak(mix), settings.grit ?? 1);
  return normalizeLoudness(fadeEdges(mix, 8e-4, 8e-4), -14, 60, 1.5);
}

export { renderRecordLoop }
