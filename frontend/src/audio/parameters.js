// Synthesis primitives, filters and generated sounds. See issues 082.

import { decibelsToGain } from './synthesis.js'

const highFrequencyDecay = brightness => .25 + .6 * brightness;
const openFilterHz = 2e4;
const musicInputDb = 3.6;
const musicMakeupDb = 3.7;
const musicTrimDb = -3.5;
const recordTrimDb = -6 - musicTrimDb;
const breakDuration = .7;
const masterCeiling = decibelsToGain(-1.6);
const alignSampleTime = (time, sampleRate) => Math.ceil(time * sampleRate - 1e-4) / sampleRate;
function createLowPass(context, frequency) {
  const event = context.createBiquadFilter();
  event.type = "lowpass";
  event.frequency.automationRate = "k-rate";
  event.frequency.value = frequency;
  event.Q.value = -3;
  return event;
}
function smoothParameter(param, value, now, timeConstant) {
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value, now, timeConstant);
  param.setValueAtTime(value, now + timeConstant * 8);
}
const volumeCurve = volume => volume <= 0 ? 0 : Math.pow(Math.min(1, volume), 1.2);
const delayLineSeconds = [.0413, .0467, .0503, .0537];
const stereoDelaySeconds = .0091;
const feedbackWidth = .85;
const spinDownReleaseSeconds = .72;
const scratchRestSeconds = 45;
const spinDownTimeConstant = .16;
const spinDownFadeSeconds = .3;
const hardSectionBoostDb = 2;
const slamResponseDb = [-11, -4];

export { alignSampleTime, breakDuration, createLowPass, delayLineSeconds, feedbackWidth, hardSectionBoostDb, highFrequencyDecay, masterCeiling, musicInputDb, musicMakeupDb, musicTrimDb, openFilterHz, recordTrimDb, scratchRestSeconds, slamResponseDb, smoothParameter, spinDownFadeSeconds, spinDownReleaseSeconds, spinDownTimeConstant, stereoDelaySeconds, volumeCurve }
