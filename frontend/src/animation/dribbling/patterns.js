// Individual style, gestures, samples and blending. See issues 065.

import { applyPose, keyframe, lazyClip, makePose, poseSize } from '../../motion/decoder.js'

const playingArmPose = {
  R: [36, 20, -14, 110],
  rw: [34, -14, 0],
  rf: [16, -14],
  rc: [2, 2],
  L: [44, 18, -40, 102],
  lw: [20, -10, 0],
  lf: [14, -16],
  lc: [2, 4]
};
const dribbleHandles = {
  flow: [null, null],
  hold: [0, 0],
  hit: [1.85, 0],
  out: [0, null],
  push: [null, 0],
  whip: [1.7, 1.2]
};
const bounceLoop = (x, y, callback) => lazyClip(x, y, {}, () => buildDribbleKeys(typeof callback == "function" ? callback() : callback));
function buildDribbleKeys(frames) {
  const items = frames.map(item => ({
    ...item,
    t: Math.round(item.t * 1e3) / 1e3
  })).sort((left, right) => left.t - right.t);
  const length = items.length;
  const values = [...new Set(items.map(item => item.t))];
  const length2 = values.length;
  const value = values[length2 - 1] - values[0];
  const pose = makePose();
  const value2 = new Float64Array(length * poseSize).fill(NaN);
  items.forEach((item, index6) => applyPose(value2.subarray(index6 * poseSize, (index6 + 1) * poseSize), item.pose));
  const val = new Float64Array(length2 * poseSize);
  const inn = new Float64Array(length2 * poseSize);
  const out = new Float64Array(length2 * poseSize);
  const mean = new Float64Array(poseSize);
  const span = new Float64Array(poseSize);
  const float64Array = new Float64Array(length + 1);
  const float64Array2 = new Float64Array(length + 1);
  const float64Array3 = new Float64Array(length + 1);
  const float64Array4 = new Float64Array(length + 1);
  const items2 = [];
  for (let index = 0; index < poseSize; index++) {
    let result = 0;
    float64Array[0] = values[0];
    float64Array2[0] = pose[index];
    items2[0] = "flow";
    result = 1;
    for (let index2 = 0; index2 < length; index2++) {
      const value3 = value2[index2 * poseSize + index];
      if (value3 === value3) {
        if (items[index2].t <= float64Array[result - 1]) {
          result--;
        }
        float64Array[result] = items[index2].t;
        float64Array2[result] = value3;
        items2[result++] = items[index2].ease;
      }
    }
    for (let index3 = 0; index3 < result; index3++) {
      const value4 = index3 ? float64Array[index3] - float64Array[index3 - 1] : 0;
      const value5 = index3 < result - 1 ? float64Array[index3 + 1] - float64Array[index3] : 0;
      const value6 = index3 ? (float64Array2[index3] - float64Array2[index3 - 1]) / value4 : 0;
      const value7 = value5 ? (float64Array2[index3 + 1] - float64Array2[index3]) / value5 : 0;
      const value8 = index3 ? value6 * value7 > 0 ? 3 * (value4 + value5) / ((2 * value5 + value4) / value6 + (value5 + 2 * value4) / value7) : 0 : value7;
      const [dribbleHandle, dribbleHandle2] = dribbleHandles[items2[index3]];
      float64Array3[index3] = dribbleHandle === null ? value8 : dribbleHandle * value6;
      float64Array4[index3] = dribbleHandle2 === null ? value8 : dribbleHandle2 * value7;
    }
    let ratio = 1 / 0;
    let ratio2 = -1 / 0;
    let result2 = 0;
    for (let index4 = 0, index5 = 0; index4 < length2; index4++) {
      for (; index5 < result - 1 && values[index4] >= float64Array[index5 + 1];) {
        index5++;
      }
      const value9 = index4 * poseSize + index;
      const value10 = index5 < result - 1 ? float64Array[index5 + 1] - float64Array[index5] : 1;
      const ratio3 = (values[index4] - float64Array[index5]) / value10;
      const value11 = 1 - ratio3;
      if (ratio3 <= 0 || index5 === result - 1) {
        val[value9] = float64Array2[index5];
        inn[value9] = ratio3 <= 0 ? float64Array3[index5] : 0;
        out[value9] = index5 < result - 1 ? float64Array4[index5] : 0;
      } else {
        const value12 = float64Array2[index5];
        const value13 = float64Array2[index5 + 1];
        const value14 = float64Array4[index5] * value10;
        const value15 = float64Array3[index5 + 1] * value10;
        val[value9] = value11 * value11 * ((1 + 2 * ratio3) * value12 + ratio3 * value14) + ratio3 * ratio3 * ((3 - 2 * ratio3) * value13 - value11 * value15);
        inn[value9] = out[value9] = (6 * ratio3 * value11 * (value13 - value12) + value11 * (1 - 3 * ratio3) * value14 + ratio3 * (3 * ratio3 - 2) * value15) / value10;
      }
      ratio = Math.min(ratio, val[value9]);
      ratio2 = Math.max(ratio2, val[value9]);
      if (index4) {
        result2 += (val[value9] + val[value9 - poseSize]) / 2 * (values[index4] - values[index4 - 1]);
      }
    }
    mean[index] = value > 0 ? result2 / value : float64Array2[0];
    span[index] = ratio2 - ratio;
  }
  return {
    times: Float64Array.from(values),
    val,
    inn,
    out,
    mean,
    span
  };
}
const standardDribbleFeet = [["L", 0, 11.5, 7, 11.5], ["R", 0, 11.5, -5, 11.5]];
function sampleDribbleFeet(steps, position, cycleLength, feet) {
  const value = cycleLength > 0 ? position - cycleLength * Math.floor(position / cycleLength) : position;
  const matches = position >= cycleLength;
  for (let index = 0; index < 2; index++) {
    let result = -1;
    let result2 = -1;
    for (let index2 = 0; index2 < steps.length; index2++) {
      if ((steps[index2][0] === "R" ? 1 : 0) === index) {
        if (steps[index2][1] <= value) {
          result = index2;
        }
        result2 = index2;
      }
    }
    const step = steps[result >= 0 ? result : matches ? result2 : steps.findIndex(item => (item[0] === "R" ? 1 : 0) === index)];
    const value2 = index * 4;
    feet[value2] = index ? -step[2] : step[2];
    feet[value2 + 1] = step[3];
    feet[value2 + 2] = step[4];
    feet[value2 + 3] = step[5] ?? 0;
  }
}
const addPoseTriples = (a, b) => a && b ? [a[0] + b[0], a[1] + b[1], a[2] + b[2]] : b;
const poseOffsetter = basePose => value => {
  const options2 = {
    ...value
  };
  for (const item of ["hip", "pel", "sp", "hd"]) {
    const value2 = addPoseTriples(basePose[item], value[item]);
    if (value2) {
      options2[item] = value2;
    }
  }
  return options2;
};
const loopDribblePose = (name, duration, keys, basePose, layers) => lazyClip(name, duration, {
  loop: true,
  lag: layers
}, () => bounceLoop(name, duration, [keyframe(-duration, basePose), ...[-1, 0, 1].flatMap(value => keys.map(item => ({
  ...item,
  t: item.t + value * duration
})))]));
const makeDribblePattern = (basePose, layers) => (name, rides, beat, feet, value, fits) => ({
  name,
  rides,
  beat,
  feet,
  body: loopDribblePose(name, rides.length, value, basePose, layers),
  fits
});

export { bounceLoop, loopDribblePose, makeDribblePattern, playingArmPose, poseOffsetter, sampleDribbleFeet, standardDribbleFeet }
