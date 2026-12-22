// Speed, gait, foot targets and movement styles. See issues 066.

import { motionSmoothstep } from '../motion/decoder.js'

function stanceRandom(interval, seed) {
  let result = Math.imul(interval ^ 2654435761, 2246822507) ^ Math.imul(seed + 1013904242, 3266489909);
  result = Math.imul(result ^ result >>> 15, 739982445);
  result = Math.imul(result ^ result >>> 12, 695872825);
  result ^= result >>> 15;
  return (result >>> 0) / 4294967296;
}
function stanceNoise(time, seed) {
  const rounded = Math.floor(time);
  const value = time - rounded;
  const value2 = stanceRandom(rounded, seed);
  return (value2 + (stanceRandom(rounded + 1, seed) - value2) * value * value * (3 - 2 * value)) * 2 - 1;
}
function chooseArmPosition(choices, time, period, seed) {
  const rounded = Math.floor(time / period);
  const value = time - rounded * period > .5 * period * stanceRandom(rounded, seed) ? rounded : rounded - 1;
  const length = choices.length;
  const choice = choices[Math.floor(stanceRandom(value - 1, seed + 1) * length)];
  let rounded2 = Math.floor(stanceRandom(value, seed + 1) * length);
  for (let index = 1; index < length && choices[rounded2 % length] === choice; index++) {
    rounded2++;
  }
  return choices[rounded2 % length];
}
function stanceDraw(time, period, seed) {
  const rounded = Math.floor(time / period);
  return stanceRandom(time - rounded * period > .5 * period * stanceRandom(rounded, seed) ? rounded : rounded - 1, seed + 1);
}
function gesturePhase(time, period, duration, chance2, seed) {
  const rounded = Math.floor(time / period);
  if (stanceRandom(rounded, seed) > chance2) {
    return -1;
  }
  const value = time - rounded * period - stanceRandom(rounded, seed + 7) * (period - duration);
  if (value > 0 && value < duration) {
    return value / duration;
  }
  return -1;
}
const jabEnvelope = phase => phase < 0 ? 0 : motionSmoothstep(0, .3, phase) * (1 - motionSmoothstep(.42, 1, phase));

export { chooseArmPosition, gesturePhase, jabEnvelope, stanceDraw, stanceNoise, stanceRandom }
