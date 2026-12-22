// Contact events, phase and footwork. See issues 066.

import { captureHz, claviclePitch, clavicleRoll, hipY, keyframedClip, leftArm, lookWeight, makePose, makePoseMask, motionClamp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, recordedChannels, recordedPoseChannels, rightArm, sampleKeyframes, sampleMotionFrame, shoulderPitch, shoulderSpread } from '../motion/decoder.js'
import { getMotion } from '../motion/load.js'

function retimeTake(id, moments, mirror = false) {
  const length = moments.length;
  const sourceTimes = moments.map(item => item[0]);
  const clipTimes = moments.map(item => item[1]);
  const tangents = new Float64Array(length);
  for (let index = 1; index < length; index++) {
    if (sourceTimes[index] <= sourceTimes[index - 1] || clipTimes[index] <= clipTimes[index - 1]) {
      throw new Error(`take ${id}: moments out of order at ${clipTimes[index]}`);
    }
  }
  const apply = value7 => (sourceTimes[value7 + 1] - sourceTimes[value7]) / (clipTimes[value7 + 1] - clipTimes[value7]);
  for (let index2 = 0; index2 < length; index2++) {
    if (length < 2) {
      tangents[index2] = 1;
    } else if (!index2) {
      tangents[index2] = apply(0);
    } else if (index2 === length - 1) {
      tangents[index2] = apply(length - 2);
    } else {
      const value = apply(index2 - 1);
      const value2 = apply(index2);
      const value3 = clipTimes[index2] - clipTimes[index2 - 1];
      const value4 = clipTimes[index2 + 1] - clipTimes[index2];
      const value5 = 2 * value4 + value3;
      const value6 = value4 + 2 * value3;
      tangents[index2] = (value5 + value6) / (value5 / value + value6 / value2);
    }
  }
  const apply2 = value7 => {
    let result = 0;
    for (; result < length - 2 && value7 >= clipTimes[result + 1];) {
      result++;
    }
    return result;
  };
  return {
    id,
    mirror,
    at: value7 => {
      if (length < 2 || value7 <= clipTimes[0]) {
        return sourceTimes[0] + (value7 - clipTimes[0]) * tangents[0];
      }
      if (value7 >= clipTimes[length - 1]) {
        return sourceTimes[length - 1] + (value7 - clipTimes[length - 1]) * tangents[length - 1];
      }
      const value8 = apply2(value7);
      const value9 = clipTimes[value8 + 1] - clipTimes[value8];
      const ratio = (value7 - clipTimes[value8]) / value9;
      const value10 = ratio * ratio;
      const value11 = value10 * ratio;
      return (2 * value11 - 3 * value10 + 1) * sourceTimes[value8] + (value11 - 2 * value10 + ratio) * value9 * tangents[value8] + (3 * value10 - 2 * value11) * sourceTimes[value8 + 1] + (value11 - value10) * value9 * tangents[value8 + 1];
    },
    rate: value7 => {
      if (length < 2 || value7 <= clipTimes[0]) {
        return tangents[0];
      }
      if (value7 >= clipTimes[length - 1]) {
        return tangents[length - 1];
      }
      const value8 = apply2(value7);
      const value9 = clipTimes[value8 + 1] - clipTimes[value8];
      const ratio = (value7 - clipTimes[value8]) / value9;
      const value10 = ratio * ratio;
      return (6 * value10 - 6 * ratio) * sourceTimes[value8] / value9 + (3 * value10 - 4 * ratio + 1) * tangents[value8] + (6 * ratio - 6 * value10) * sourceTimes[value8 + 1] / value9 + (3 * value10 - 2 * ratio) * tangents[value8 + 1];
    }
  };
}
const gravityMetresPerSecondSquared = 9.81;
const unrecordedChannels = Array.from({
  length: poseSize
}, (first, second) => second).filter(item => !recordedPoseChannels.includes(item));
function recordedClip(name, duration, take, options2 = {}) {
  let track = null;
  let fallback = null;
  const resolveTrack = () => track ?? (getMotion()?.acts.has(take.id) ? track = bakeRecordedClip(name, duration, take, options2) : fallback ??= stillPoseTrack(options2.base));
  return {
    name,
    dur: duration,
    loop: false,
    lag: 0,
    mask: makePoseMask(options2.mask),
    get times() {
      return resolveTrack().times;
    },
    get val() {
      return resolveTrack().val;
    },
    get inn() {
      return resolveTrack().inn;
    },
    get out() {
      return resolveTrack().out;
    },
    get mean() {
      return resolveTrack().mean;
    },
    get span() {
      return resolveTrack().span;
    }
  };
}
function stillPoseTrack(basePose) {
  const pose = makePose(basePose ?? {});
  const float64Array = new Float64Array(poseSize);
  return {
    times: new Float64Array(1),
    val: pose,
    inn: float64Array,
    out: float64Array,
    mean: pose,
    span: float64Array
  };
}
function bakeRecordedClip(name, duration, take, options2) {
  const recording = getMotion().acts.get(take.id);
  const sampled = new Float64Array(recordedChannels);
  const velocity = new Float64Array(recordedChannels);
  const pose = new Float64Array(poseSize);
  const value = take.at(0);
  const value2 = take.at(duration);
  if (value < recording.from - .05 || value2 > recording.from + (recording.n - 1) / captureHz + .05) {
    console.warn(`${name}: ${take.id} has only ${recording.from.toFixed(2)} to ${(recording.from + (recording.n - 1) / captureHz).toFixed(2)} s, wanted ${value.toFixed(2)} to ${value2.toFixed(2)}`);
  }
  const items = [0];
  for (let index = 0; index < duration - .012;) {
    index = Math.min(duration, index + motionClamp(1 / (captureHz * Math.max(.1, take.rate(index))), 1 / 60, 1 / 30));
    if (duration - index < .012) {
      index = duration;
    }
    items.push(index);
  }
  const value3 = options2.flight?.filter(value14 => value14 > 0 && value14 < duration) ?? [];
  const apply = value14 => {
    let result3 = 0;
    for (let index7 = 1; index7 < items.length; index7++) {
      if (Math.abs(items[index7] - value14) < Math.abs(items[result3] - value14)) {
        result3 = index7;
      }
    }
    if (result3 > 0 && result3 < items.length - 1 && Math.abs(items[result3] - value14) < .012) {
      items[result3] = value14;
    } else {
      items.splice(items.findIndex(item => item > value14), 0, value14);
    }
  };
  value3.forEach(apply);
  if (options2.anew !== undefined && options2.anew > .02 && options2.anew < duration - .02) {
    apply(options2.anew);
    items.splice(items.indexOf(options2.anew), 0, options2.anew);
  }
  const length = items.length;
  const times = Float64Array.from(items);
  const val = new Float64Array(length * poseSize);
  const inn = new Float64Array(length * poseSize);
  const out = new Float64Array(length * poseSize);
  const value4 = keyframedClip(name, duration, options2.keys?.length ? options2.keys : [{
    t: 0,
    pose: {},
    ease: "flow"
  }], {
    base: options2.base ?? {}
  });
  const float64Array = new Float64Array(poseSize);
  const value5 = options2.over ? makePoseMask({
    hips: 0,
    torso: 0,
    head: 0,
    L: 0,
    R: 0,
    legs: 0,
    ...options2.over.mask
  }) : null;
  if (value5) {
    value5[poseSize - 1] = 0;
  }
  if (value5) {
    value5[lookWeight] = options2.over.mask.head ?? 0;
  }
  const items2 = [...unrecordedChannels, ...(options2.own ?? [])];
  const mix = options2.mix;
  const value6 = mix && getMotion().acts.get(mix.take.id);
  const value7 = mix?.mask ? makePoseMask({
    hips: 0,
    torso: 0,
    head: 0,
    L: 0,
    R: 0,
    legs: 0,
    ...mix.mask
  }) : null;
  if (mix && !value6) {
    console.warn(`${name}: no recording ${mix.take.id}`);
  }
  const [value8, value9] = options2.flight ? [take.at(options2.flight[0]), take.at(options2.flight[1])] : [0, 0];
  const ratio = gravityMetresPerSecondSquared / recording.unit;
  const apply2 = (x, target, z) => {
    const value14 = take.at(x);
    sampleMotionFrame(recording, Math.min(recording.n - 1, Math.max(0, (value14 - recording.from) * captureHz)), take.mirror, sampled, velocity);
    for (let index7 = 0; index7 < recordedPoseChannels.length; index7++) {
      pose[recordedPoseChannels[index7]] = sampled[index7];
    }
    sampleKeyframes(value4, x, float64Array);
    for (const item of items2) {
      pose[item] = float64Array[item];
    }
    if (value14 > value8 && value14 < value9) {
      pose[hipY] -= .5 * ratio * (value14 - value8) * (value9 - value14);
    }
    if (mix && value6 && x > mix.from) {
      const value15 = motionSmoothstep(mix.from, mix.to, x);
      const value16 = mix.take.at(x);
      const value17 = mix.flight ?? options2.flight;
      sampleMotionFrame(value6, Math.min(value6.n - 1, Math.max(0, (value16 - value6.from) * captureHz)), mix.take.mirror, sampled, velocity);
      for (let index8 = 0; index8 < recordedPoseChannels.length; index8++) {
        const recordedPoseChannel = recordedPoseChannels[index8];
        let result3 = sampled[index8];
        if (recordedPoseChannel === hipY && value17 && value16 > mix.take.at(value17[0]) && value16 < mix.take.at(value17[1])) {
          result3 -= .5 * gravityMetresPerSecondSquared / value6.unit * (value16 - mix.take.at(value17[0])) * (mix.take.at(value17[1]) - value16);
        }
        if (recordedPoseChannel === pelvisYaw || recordedPoseChannel === pelvisRoll || recordedPoseChannel === pelvisPitch) {
          result3 -= 360 * Math.round((result3 - pose[recordedPoseChannel]) / 360);
        }
        pose[recordedPoseChannel] += (result3 - pose[recordedPoseChannel]) * value15 * (value7 ? value7[recordedPoseChannel] : 1);
      }
    }
    for (const item2 of [leftArm, rightArm]) {
      const value18 = pose[item2 + shoulderPitch];
      const distance = Math.hypot(value18, pose[item2 + shoulderSpread]);
      pose[item2 + clavicleRoll] += motionClamp(value18 * .05, -7, 8);
      pose[item2 + claviclePitch] += Math.max(0, distance - 40) * .09;
    }
    if (value5) {
      sampleKeyframes(options2.over.clip, x, float64Array);
      for (let index9 = 0; index9 < poseSize; index9++) {
        if (value5[index9]) {
          pose[index9] += (float64Array[index9] - pose[index9]) * value5[index9];
        }
      }
    }
    options2.shape?.(pose, x);
    target.set(pose, z);
  };
  for (let index2 = 0; index2 < length; index2++) {
    apply2(times[index2] + (index2 > 0 && times[index2 - 1] === times[index2] ? 1e-7 : 0), val, index2 * poseSize);
  }
  const value10 = .004;
  const float64Array2 = new Float64Array(poseSize);
  const float64Array3 = new Float64Array(poseSize);
  for (let index3 = 0; index3 < length; index3++) {
    const time = times[index3];
    const value11 = index3 * poseSize;
    const value12 = value3.includes(time);
    const maxValue = Math.max(0, time - value10);
    const minValue = Math.min(duration, time + value10);
    apply2(maxValue, float64Array2, 0);
    apply2(minValue, float64Array3, 0);
    for (let index4 = 0; index4 < poseSize; index4++) {
      inn[value11 + index4] = out[value11 + index4] = (float64Array3[index4] - float64Array2[index4]) / (minValue - maxValue);
      if (value12) {
        inn[value11 + index4] = (val[value11 + index4] - float64Array2[index4]) / (time - maxValue);
        out[value11 + index4] = (float64Array3[index4] - val[value11 + index4]) / (minValue - time);
      } else {
        if (times[index3 + 1] === time) {
          inn[value11 + index4] = out[value11 + index4] = (val[value11 + index4] - float64Array2[index4]) / (time - maxValue);
        } else {
          if (index3 > 0 && times[index3 - 1] === time) {
            inn[value11 + index4] = out[value11 + index4] = (float64Array3[index4] - val[value11 + index4]) / (minValue - time);
          }
        }
      }
    }
  }
  const mean = new Float64Array(poseSize);
  const span = new Float64Array(poseSize);
  for (let index5 = 0; index5 < poseSize; index5++) {
    let result = val[index5];
    let result2 = val[index5];
    for (let index6 = 1; index6 < length; index6++) {
      const value13 = val[index6 * poseSize + index5];
      result = Math.min(result, value13);
      result2 = Math.max(result2, value13);
      mean[index5] += (value13 + val[(index6 - 1) * poseSize + index5]) / 2 * ((times[index6] - times[index6 - 1]) / duration);
    }
    span[index5] = result2 - result;
  }
  return {
    times,
    val,
    inn,
    out,
    mean,
    span
  };
}

export { recordedClip, retimeTake }
