// Mixer and playback control. See issues 087.

import { breakDuration, createLowPass, delayLineSeconds, feedbackWidth, highFrequencyDecay, masterCeiling, musicInputDb, musicMakeupDb, musicTrimDb, openFilterHz, recordTrimDb, smoothParameter, stereoDelaySeconds, volumeCurve } from './parameters.js'
import { decibelsToGain } from './synthesis.js'

// Extend the mono room impulse with four feedback delays, normalize the summed reflections and widen the stereo field with opposite-polarity copies delayed by 9.1 ms.
class RoomReverb {
  in;
  out;
  constructor(context, impulse, space) {
    const forceMono = value4 => {
      value4.channelCount = 1;
      value4.channelCountMode = "explicit";
      return value4;
    };
    const createGain = value4 => {
      const gain = context.createGain();
      gain.gain.value = value4;
      return gain;
    };
    const createMonoDelay = value4 => {
      const value5 = forceMono(context.createDelay(value4 + .004));
      value5.delayTime.value = value4;
      return value5;
    };
    const {
      t60: decaySeconds,
      bright: brightness,
      d3: thirdReflectionMeters
    } = space.ir;
    const reflectionSum = createGain(1);
    const delayTimesSeconds = delayLineSeconds.map(item26 => item26 + (thirdReflectionMeters / 343 - item26) * (space.flutter ?? 0));
    this.in = forceMono(context.createConvolver());
    this.in.normalize = false;
    this.in.buffer = impulse;
    this.in.connect(reflectionSum);
    this.out = createGain(0);
    const feedbackHighShelf = context.createBiquadFilter();
    const loopDurationSeconds = delayTimesSeconds.reduce((first, second) => first + second, 0);
    feedbackHighShelf.type = "highshelf";
    feedbackHighShelf.frequency.value = 2600;
    feedbackHighShelf.gain.value = -60 * (loopDurationSeconds / decaySeconds) * (1 / highFrequencyDecay(brightness) - 1);
    let previousStage = this.in;
    let normalizationEnergy = 1;
    let cumulativeSquaredGain = 1;
    const firstDelay = createMonoDelay(delayTimesSeconds[0]);
    delayTimesSeconds.forEach((item26, index16) => {
      const value4 = index16 ? createMonoDelay(item26) : firstDelay;
      const value5 = Math.pow(10, -3 * item26 / decaySeconds);
      const gain = createGain(value5);
      previousStage.connect(value4).connect(gain).connect(reflectionSum);
      previousStage = gain;
      normalizationEnergy += (cumulativeSquaredGain *= value5 * value5) / (1 - Math.pow(10, -6 * loopDurationSeconds / decaySeconds));
    });
    previousStage.connect(feedbackHighShelf).connect(firstDelay);
    if (space.slap) {
      const monoDelay = createMonoDelay(space.slap[0] / 343);
      this.in.connect(monoDelay).connect(createGain(space.slap[1])).connect(reflectionSum);
    }
    reflectionSum.gain.value = 1 / Math.sqrt(normalizationEnergy);
    const sideDelay = createMonoDelay(stereoDelaySeconds);
    const sideGain = createGain(feedbackWidth);
    const polarityInverter = createGain(-1);
    const stereoMerger = context.createChannelMerger(2);
    reflectionSum.connect(this.out);
    reflectionSum.connect(sideDelay).connect(sideGain).connect(stereoMerger, 0, 0);
    sideGain.connect(polarityInverter).connect(stereoMerger, 0, 1);
    stereoMerger.connect(this.out);
  }
}
// Map the five volume controls through a 1.2 power curve and send UI cues at the effects level directly to the output compressor so they bypass the world bus during pause and visibility fades.
class AudioMixer {
  constructor(context, bank) {
    this.ctx = context;
    this.bank = bank;
    const createGain = (value4 = 1) => {
      const gain = context.createGain();
      gain.gain.value = value4;
      return gain;
    };
    const createTrackedLowpass = () => {
      const lowPass = createLowPass(context, openFilterHz);
      this.tones.set(lowPass, openFilterHz);
      return lowPass;
    };
    const createCompressor = (value4, value5, value6, value7, value8) => {
      const dynamicsCompressor = context.createDynamicsCompressor();
      dynamicsCompressor.threshold.value = value4;
      dynamicsCompressor.ratio.value = value5;
      dynamicsCompressor.knee.value = value6;
      dynamicsCompressor.attack.value = value7;
      dynamicsCompressor.release.value = value8;
      return dynamicsCompressor;
    };
    const outputCompressor = createCompressor(-4, 20, 0, .001, .08);
    const createWaveShaper = (first, second) => {
      const waveShaper = context.createWaveShaper();
      waveShaper.curve = limiterCurve(first, second);
      return waveShaper;
    };
    this.master = createGain();
    outputCompressor.connect(createGain(decibelsToGain(-2.3))).connect(createWaveShaper(.7, masterCeiling)).connect(this.master).connect(context.destination);
    this.world = createGain();
    this.muffle = createTrackedLowpass();
    this.world.connect(this.muffle).connect(outputCompressor);
    this.ui = createGain();
    this.ui.connect(outputCompressor);
    this.music = createTrackedLowpass();
    this.musicDuck = createGain();
    this.musicVol = createGain(decibelsToGain(musicTrimDb + 6));
    this.music.connect(this.musicDuck).connect(createCompressor(-16, 2.2, 10, .015, .11)).connect(createGain(decibelsToGain(musicMakeupDb - musicInputDb - 6))).connect(createWaveShaper(.27, .43)).connect(this.musicVol).connect(this.world);
    this.records = createTrackedLowpass();
    this.recordDuck = createGain();
    this.records.connect(this.recordDuck).connect(createGain(decibelsToGain(recordTrimDb))).connect(this.musicVol);
    this.verbIn = createGain();
    this.musicVerb = createGain();
    this.musicVerb.connect(this.verbIn);
    const connectReverbSend = (first, second) => {
      first.connect(createGain(second)).connect(this.verbIn);
    };
    this.zones = [createGain(), createGain(), createGain()];
    this.zones.forEach((item26, index16) => {
      item26.connect(this.world);
      connectReverbSend(item26, [.1, .17, .27][index16]);
    });
    this.voice = createGain();
    this.voice.connect(this.world);
    connectReverbSend(this.voice, .2);
    this.crowd = createTrackedLowpass();
    this.crowdVol = createGain();
    this.crowd.connect(this.crowdVol).connect(this.world);
    connectReverbSend(this.crowdVol, .16);
    this.air = createGain();
    this.air.connect(this.world);
  }
  records;
  music;
  musicVerb;
  zones;
  voice;
  crowd;
  air;
  ui;
  musicVol;
  musicDuck;
  recordDuck;
  crowdVol;
  world;
  muffle;
  verbIn;
  rooms = [];
  master;
  paused = false;
  ducked = 0;
  levels = new Map();
  parted = 0;
  tones = new Map();
  tap(destination) {
    this.master.connect(destination);
  }
  setVolumes(volumes) {
    const nowSeconds = this.ctx.currentTime;
    const setGain = (first, value4) => {
      if (nowSeconds) {
        smoothParameter(first.gain, value4, nowSeconds, .03);
      } else {
        first.gain.value = value4;
      }
    };
    const effectsGain = volumeCurve(volumes.sfx);
    const crowdGain = volumeCurve(volumes.crowd);
    const musicGain = volumeCurve(volumes.music);
    setGain(this.master, volumeCurve(volumes.master));
    setGain(this.musicVol, musicGain * decibelsToGain(musicTrimDb + 6));
    setGain(this.musicVerb, musicGain);
    for (const zone of this.zones) {
      setGain(zone, effectsGain);
      this.levels.set(zone, effectsGain);
    }
    this.levels.set(this.crowdVol, crowdGain);
    setGain(this.ui, effectsGain);
    setGain(this.voice, volumeCurve(volumes.voice));
    setGain(this.crowdVol, crowdGain);
    setGain(this.air, Math.min(effectsGain, crowdGain));
  }
  setSpace(space, wet) {
    const impulseBuffer = this.bank.get(wet);
    if (!impulseBuffer) {
      return;
    }
    const nowSeconds = this.ctx.currentTime;
    const nextRoom = new RoomReverb(this.ctx, impulseBuffer, space);
    for (const item26 of this.rooms.splice(0)) {
      this.verbIn.disconnect(item26.in);
      smoothParameter(item26.out.gain, 0, nowSeconds + .4, .3);
      setTimeout(() => item26.out.disconnect(), 3e3);
    }
    this.verbIn.connect(nextRoom.in);
    nextRoom.out.connect(this.world);
    smoothParameter(nextRoom.out.gain, space.wet, nowSeconds, .1);
    this.rooms.push(nextRoom);
  }
  tone(filter, cutoff, decay = .06) {
    const previousCutoffHz = this.tones.get(filter);
    if (!(Math.abs(Math.log2(cutoff / previousCutoffHz)) < .03)) {
      this.tones.set(filter, cutoff);
      smoothParameter(filter.frequency, Math.min(openFilterHz, cutoff), this.ctx.currentTime, decay);
    }
  }
  duck(amount, attack = .12, release = .25, ramp = .012, startTime = this.ctx.currentTime) {
    if (!(startTime > this.parted - .03 && startTime < this.parted + breakDuration)) {
      this.ducked = startTime + attack + release * 3;
      for (const {
        gain
      } of [this.musicDuck, this.recordDuck]) {
        gain.cancelScheduledValues(startTime);
        gain.setTargetAtTime(decibelsToGain(-amount), startTime, ramp);
        smoothParameter(gain, 1, startTime + attack, release);
      }
      if (this.parted > startTime) {
        this.free();
      }
    }
  }
  free() {
    const restoreAtSeconds = Math.max(this.ctx.currentTime, this.parted - .02);
    for (const {
      gain
    } of [this.musicDuck, this.recordDuck]) {
      smoothParameter(gain, 1, restoreAtSeconds, .004);
    }
    this.ducked = this.parted + breakDuration;
  }
  yield(attenuationDb, cueTimeSeconds) {
    if (cueTimeSeconds < this.ducked) {
      return;
    }
    const {
      gain: recordGain
    } = this.recordDuck;
    recordGain.cancelScheduledValues(cueTimeSeconds);
    recordGain.setTargetAtTime(decibelsToGain(-attenuationDb), cueTimeSeconds, .004);
    smoothParameter(recordGain, 1, cueTimeSeconds + .07, .06);
  }
  part(dropTimeSeconds) {
    if (Math.abs(dropTimeSeconds - this.parted) < .005) {
      return;
    }
    const cancelFromSeconds = Math.max(this.ctx.currentTime, Math.min(dropTimeSeconds, this.parted > this.ctx.currentTime ? this.parted : dropTimeSeconds) - .03);
    this.parted = dropTimeSeconds;
    for (const [{
      gain: level
    }, level2] of this.levels) {
      level.cancelScheduledValues(cancelFromSeconds);
      level.setTargetAtTime(level2 * decibelsToGain(-3), Math.max(cancelFromSeconds, dropTimeSeconds - .03), .008);
      smoothParameter(level, level2, dropTimeSeconds + breakDuration, .12);
    }
    this.free();
  }
  setPaused(paused) {
    if (paused === this.paused) {
      return;
    }
    this.paused = paused;
    const nowSeconds = this.ctx.currentTime;
    this.tone(this.muffle, paused ? 420 : openFilterHz, paused ? .09 : .14);
    smoothParameter(this.world.gain, paused ? .62 : 1, nowSeconds, .1);
  }
  leave(fade) {
    const worldGain = this.world.gain;
    const nowSeconds = this.ctx.currentTime;
    const restoredGain = this.paused ? .62 : 1;
    worldGain.cancelScheduledValues(nowSeconds);
    worldGain.setTargetAtTime(restoredGain, nowSeconds, .1);
    if (fade) {
      worldGain.setTargetAtTime(0, nowSeconds + 8, 1);
      worldGain.setValueAtTime(0, nowSeconds + 16);
    } else {
      worldGain.setValueAtTime(restoredGain, nowSeconds + .8);
    }
  }
}
function limiterCurve(threshold, ceiling) {
  const float32Array = new Float32Array(4097);
  const value = ceiling - threshold;
  for (let index = 0; index < 4097; index++) {
    const value2 = index / 4096 * 2 - 1;
    const value3 = Math.abs(value2);
    float32Array[index] = Math.sign(value2) * (value3 <= threshold ? value3 : threshold + value * Math.tanh((value3 - threshold) / value));
  }
  return float32Array;
}

export { AudioMixer, limiterCurve }
