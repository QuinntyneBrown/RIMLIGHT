// Interpolate the shoe surface from perimeter and height samples. See issues 075.

import { CubicProfile, mixBodyValue, smoothBodyStep, unitBodyValue } from './fields.js'
import { sampleCatmullRom } from './head.js'

const soleOutline = [[0, -9.3], [-2.95, -8.35], [-4.6, -5.6], [-4.8, -1.6], [-4.4, 2.6], [-4.8, 6.8], [-5.75, 11.2], [-6.05, 15.4], [-5.1, 19.9], [-2.95, 23.2], [-.5, 24.3], [2.5, 23.1], [5.2, 19.8], [6.5, 15.5], [6.65, 11.3], [6, 7], [5.3, 2.6], [5.1, -1.5], [4.8, -5.6], [3, -8.4]];
const lastPerimeterSteps = 128;
const lastRiseSteps = 24;
const lastColumnStride = (lastRiseSteps + 1) * 3;
const soleOutlineSubdivisions = 12;
function makeShoeProfile(controlPoints, reflect = false) {
  const count = controlPoints.length;
  const sign = reflect ? -1 : 1;
  const items = controlPoints.map(item => item[0]);
  const items2 = controlPoints.map(item => item[1]);
  const cubicProfile = new CubicProfile(-items[1], 2 - items[count - 2], [-items[1], ...items, 2 - items[count - 2]], [sign * items2[1], ...items2, sign * items2[count - 2]], 60);
  return value => cubicProfile.at(value);
}
const shoeSideProgress = perimeter => {
  const value = perimeter - Math.floor(perimeter);
  if (value < .5) {
    return value * 2;
  }
  return 2 - value * 2;
};
const shoeSideSign = perimeter => perimeter - Math.floor(perimeter) < .5 ? -1 : 1;
// Fit the upper to the leg in foot space using 128 samples around the sole and 24 intervals from sole to collar.
class ShoeLast {
  constructor(form, metersPerCm, floorY, soleRise, fitCollar2, legField) {
    this.u = metersPerCm;
    this.yb = floorY;
    this.spring = soleRise;
    this.leg = legField;
    const outline = sampleCatmullRom(soleOutline.map(([item26, item27]) => [item26, 0, item27]), soleOutline.length * soleOutlineSubdivisions, true);
    const halfCount = outline.length / 2;
    const arcLengths = [0, 1].map(item26 => {
      const items7 = [0];
      for (let index28 = 1; index28 <= halfCount; index28++) {
        const value32 = outline[item26 * halfCount + index28 - 1];
        const value33 = outline[(item26 * halfCount + index28) % outline.length];
        items7.push(items7[index28 - 1] + Math.hypot(value33[0] - value32[0], value33[2] - value32[2]));
      }
      return items7;
    });
    this.per = (arcLengths[0][halfCount] + arcLengths[1][halfCount]) * metersPerCm;
    for (let index16 = 0; index16 < lastPerimeterSteps; index16++) {
      const value4 = index16 < lastPerimeterSteps / 2 ? 0 : 1;
      const arcLength = arcLengths[value4];
      const value5 = (index16 - value4 * (lastPerimeterSteps / 2)) / (lastPerimeterSteps / 2) * arcLength[halfCount];
      let result2 = 1;
      for (; arcLength[result2] < value5;) {
        result2++;
      }
      const ratio = (value5 - arcLength[result2 - 1]) / (arcLength[result2] - arcLength[result2 - 1]);
      const value6 = outline[value4 * halfCount + result2 - 1];
      const value7 = outline[(value4 * halfCount + result2) % outline.length];
      this.rim[index16 * 4] = mixBodyValue(value6[0], value7[0], ratio);
      this.rim[index16 * 4 + 1] = mixBodyValue(value6[2], value7[2], ratio);
    }
    for (let index17 = 0; index17 < lastPerimeterSteps; index17++) {
      const value8 = (index17 + lastPerimeterSteps - 1) % lastPerimeterSteps * 4;
      const value9 = (index17 + 1) % lastPerimeterSteps * 4;
      const value10 = this.rim[value9] - this.rim[value8];
      const value11 = this.rim[value9 + 1] - this.rim[value8 + 1];
      const distance = Math.hypot(value10, value11);
      this.rim[index17 * 4 + 2] = -value11 / distance;
      this.rim[index17 * 4 + 3] = value10 / distance;
    }
    this.lip = makeShoeProfile(form.lip);
    this.pad = makeShoeProfile(form.pad);
    const makeProfile = (first, second = false) => makeShoeProfile(form.net.map(item26 => [item26[0], item26[first]]), second);
    const profiles = [1, 2, 3, 4, 5, 6].map(item26 => makeProfile(item26));
    const fittedCollar = [-1, 1].map(item26 => {
      const items7 = form.net.map(item27 => item27[0] > .31 ? [item27[7] * item26, item27[9]] : fitCollar2(item27[7] * item26, item27[8], item27[9], this.pad(item27[0])));
      return [makeShoeProfile(items7.map((item27, index28) => [form.net[index28][0], item27[0]]), true), makeShoeProfile(items7.map((item27, index28) => [form.net[index28][0], item27[1]]))];
    });
    const collarX = makeProfile(7, true);
    const collarY = makeProfile(8);
    const collarZ = makeProfile(9);
    const controls = Array.from({
      length: 5
    }, () => new Float64Array(3));
    const tangents = Array.from({
      length: 5
    }, () => new Float64Array(3));
    const samples = new Float64Array(99);
    for (let index18 = 0; index18 < lastPerimeterSteps; index18++) {
      const ratio2 = index18 / lastPerimeterSteps;
      const value12 = shoeSideProgress(ratio2);
      const value13 = shoeSideSign(ratio2);
      const [items, items2, items3, items4] = [this.rim[index18 * 4], this.rim[index18 * 4 + 1], this.rim[index18 * 4 + 2], this.rim[index18 * 4 + 3]];
      const items5 = profiles.map(callback3 => callback3(value12));
      const [callback, callback2] = fittedCollar[value13 < 0 ? 0 : 1];
      const value14 = callback(value12);
      const value15 = callback2(value12);
      const value16 = value14 - collarX(value12) * value13;
      const value17 = value15 - collarZ(value12);
      controls[0][0] = items - items3 * .55;
      controls[0][1] = this.lip(value12) - .6;
      controls[0][2] = items2 - items4 * .55;
      controls[4][0] = value14;
      controls[4][1] = collarY(value12);
      controls[4][2] = value15;
      const value18 = value14 - controls[0][0];
      const value19 = value15 - controls[0][2];
      const value20 = -value18 * items4 + value19 * items3;
      for (let index19 = 1; index19 < 4; index19++) {
        const value21 = items5[index19 * 2 - 2];
        const value22 = value20 * [0, .1, .34, .68][index19];
        const value23 = [0, 0, .1, .5][index19];
        controls[index19][0] = controls[0][0] + items3 * value21 - items4 * value22 + value16 * value23;
        controls[index19][1] = controls[0][1] + items5[index19 * 2 - 1];
        controls[index19][2] = controls[0][2] + items4 * value21 + items3 * value22 + value17 * value23;
      }
      const items6 = [0, 1, 2, 3].map(item26 => Math.hypot(controls[item26 + 1][0] - controls[item26][0], controls[item26 + 1][1] - controls[item26][1], controls[item26 + 1][2] - controls[item26][2]) || 1e-6);
      for (let index20 = 0; index20 < 3; index20++) {
        for (let index21 = 1; index21 < 4; index21++) {
          tangents[index21][index20] = (controls[index21 + 1][index20] - controls[index21][index20]) / items6[index21] * (items6[index21 - 1] / (items6[index21] + items6[index21 - 1])) + (controls[index21][index20] - controls[index21 - 1][index20]) / items6[index21 - 1] * (items6[index21] / (items6[index21] + items6[index21 - 1]));
        }
        tangents[0][index20] = 1.5 * (controls[1][index20] - controls[0][index20]) / items6[0] - .5 * tangents[1][index20];
        tangents[4][index20] = 1.5 * (controls[4][index20] - controls[3][index20]) / items6[3] - .5 * tangents[3][index20];
      }
      for (let index22 = 0; index22 <= 32; index22++) {
        const minValue = Math.min(3, index22 >> 3);
        const value24 = index22 / 8 - minValue;
        const value25 = value24 * value24;
        const value26 = value25 * value24;
        for (let index23 = 0; index23 < 3; index23++) {
          samples[index22 * 3 + index23] = (2 * value26 - 3 * value25 + 1) * controls[minValue][index23] + (value26 - 2 * value25 + value24) * items6[minValue] * tangents[minValue][index23] + (3 * value25 - 2 * value26) * controls[minValue + 1][index23] + (value26 - value25) * items6[minValue] * tangents[minValue + 1][index23];
        }
      }
      const float64Array2 = new Float64Array(33);
      for (let index24 = 1; index24 <= 32; index24++) {
        float64Array2[index24] = float64Array2[index24 - 1] + Math.hypot(samples[index24 * 3] - samples[index24 * 3 - 3], samples[index24 * 3 + 1] - samples[index24 * 3 - 2], samples[index24 * 3 + 2] - samples[index24 * 3 - 1]);
      }
      this.len[index18] = float64Array2[32] * metersPerCm;
      for (let index25 = 0, index26 = 1; index25 <= lastRiseSteps; index25++) {
        const ratio3 = float64Array2[32] * index25 / lastRiseSteps;
        for (; index26 < 32 && float64Array2[index26] < ratio3;) {
          index26++;
        }
        const value27 = unitBodyValue((ratio3 - float64Array2[index26 - 1]) / (float64Array2[index26] - float64Array2[index26 - 1] || 1));
        const value28 = index18 * lastColumnStride + index25 * 3;
        for (let index27 = 0; index27 < 3; index27++) {
          this.p[value28 + index27] = mixBodyValue(samples[index26 * 3 - 3 + index27], samples[index26 * 3 + index27], value27) * metersPerCm;
        }
        this.p[value28 + 1] += floorY;
        if (value12 > .5 || index25 < lastRiseSteps * .3) {
          continue;
        }
        const value29 = .3 * metersPerCm;
        const value30 = ((.95 + 2 * this.pad(value12) * index25 / lastRiseSteps) * metersPerCm - legField(this.p[value28], this.p[value28 + 1], this.p[value28 + 2])) * smoothBodyStep(.5, .36, value12);
        const value31 = value30 > value29 ? value30 : value30 > -value29 ? (value30 + value29) ** 2 / (4 * value29) : 0;
        this.p[value28] += items3 * value31;
        this.p[value28 + 2] += items4 * value31;
      }
    }
  }
  per;
  lip;
  pad;
  p = new Float64Array(lastPerimeterSteps * lastColumnStride);
  len = new Float64Array(lastPerimeterSteps);
  rim = new Float64Array(lastPerimeterSteps * 4);
  at(perimeter, rise, out) {
    const value4 = (perimeter - Math.floor(perimeter)) * lastPerimeterSteps;
    const rounded = Math.floor(value4);
    const value5 = Math.min(.999999, Math.max(0, rise)) * lastRiseSteps;
    const rounded2 = Math.floor(value5);
    const value6 = cubicShoeWeights(value4 - rounded, lastPerimeterWeights);
    const value7 = cubicShoeWeights(value5 - rounded2, lastRiseWeights);
    const value8 = this.p;
    out[0] = out[1] = out[2] = 0;
    for (let index16 = 0; index16 < 4; index16++) {
      const value9 = (rounded + index16 - 1 + lastPerimeterSteps) % lastPerimeterSteps * lastColumnStride;
      for (let index17 = 0; index17 < 4; index17++) {
        const value10 = rounded2 + index17 - 1;
        const value11 = value6[index16] * value7[index17];
        if (value10 < 0) {
          for (let index18 = 0; index18 < 3; index18++) {
            out[index18] += value11 * (2 * value8[value9 + index18] - value8[value9 + 3 + index18]);
          }
        } else if (value10 > lastRiseSteps) {
          for (let index19 = 0; index19 < 3; index19++) {
            out[index19] += value11 * (2 * value8[value9 + lastRiseSteps * 3 + index19] - value8[value9 + lastRiseSteps * 3 - 3 + index19]);
          }
        } else {
          for (let index20 = 0; index20 < 3; index20++) {
            out[index20] += value11 * value8[value9 + value10 * 3 + index20];
          }
        }
      }
    }
  }
  frame(perimeter, rise, out) {
    this.at(perimeter, rise, lastPointScratch);
    this.at(perimeter - .004, rise, lastBeforeScratch);
    this.at(perimeter + .004, rise, lastAfterScratch);
    this.at(perimeter, Math.max(0, rise - .02), lastLowerScratch);
    this.at(perimeter, Math.min(1, rise + .02), lastUpperScratch);
    const value4 = lastAfterScratch[0] - lastBeforeScratch[0];
    const value5 = lastAfterScratch[1] - lastBeforeScratch[1];
    const value6 = lastAfterScratch[2] - lastBeforeScratch[2];
    let result2 = lastUpperScratch[0] - lastLowerScratch[0];
    let result3 = lastUpperScratch[1] - lastLowerScratch[1];
    let result4 = lastUpperScratch[2] - lastLowerScratch[2];
    let ratio = 1 / (Math.hypot(result2, result3, result4) || 1);
    result2 *= ratio;
    result3 *= ratio;
    result4 *= ratio;
    let result5 = value5 * result4 - value6 * result3;
    let result6 = value6 * result2 - value4 * result4;
    let result7 = value4 * result3 - value5 * result2;
    ratio = 1 / (Math.hypot(result5, result6, result7) || 1);
    result5 *= ratio;
    result6 *= ratio;
    result7 *= ratio;
    out[0] = lastPointScratch[0];
    out[1] = lastPointScratch[1];
    out[2] = lastPointScratch[2];
    out[3] = result2;
    out[4] = result3;
    out[5] = result4;
    out[6] = result5;
    out[7] = result6;
    out[8] = result7;
  }
  across(z, bow = 0, slope = 0) {
    const items = [];
    const float64Array2 = new Float64Array(3);
    for (let index16 = 0; index16 <= 20; index16++) {
      const value4 = mixBodyValue(.5, 1.5, index16 / 20);
      const value5 = 2 * (value4 - 1);
      const value6 = (z - bow * value5 * value5 + slope * value5) * this.u;
      this.at(value4 / 2, 0, float64Array2);
      if (float64Array2[2] < value6) {
        continue;
      }
      let result2 = 0;
      let result3 = 1;
      for (let index17 = 0; index17 < 12; index17++) {
        const ratio = (result2 + result3) / 2;
        this.at(value4 / 2, ratio, float64Array2);
        if (float64Array2[2] > value6) {
          result2 = ratio;
        } else {
          result3 = ratio;
        }
      }
      items.push([value4, result2]);
    }
    return items;
  }
  length(perimeter) {
    const value4 = (perimeter - Math.floor(perimeter)) * lastPerimeterSteps;
    const rounded = Math.floor(value4);
    return mixBodyValue(this.len[rounded], this.len[(rounded + 1) % lastPerimeterSteps], value4 - rounded);
  }
  plan(perimeter, out) {
    const value4 = (perimeter - Math.floor(perimeter)) * lastPerimeterSteps;
    const rounded = Math.floor(value4);
    const value5 = rounded * 4;
    const value6 = (rounded + 1) % lastPerimeterSteps * 4;
    const value7 = value4 - rounded;
    const rim = this.rim;
    out[0] = mixBodyValue(rim[value5], rim[value6], value7) * this.u;
    out[1] = mixBodyValue(rim[value5 + 1], rim[value6 + 1], value7) * this.u;
    const value8 = mixBodyValue(rim[value5 + 2], rim[value6 + 2], value7);
    const value9 = mixBodyValue(rim[value5 + 3], rim[value6 + 3], value7);
    const ratio = 1 / Math.hypot(value8, value9);
    out[2] = value8 * ratio;
    out[3] = value9 * ratio;
  }
  floor(z) {
    return this.spring(z);
  }
}
const lastPointScratch = new Float64Array(3);
const lastBeforeScratch = new Float64Array(3);
const lastAfterScratch = new Float64Array(3);
const lastLowerScratch = new Float64Array(3);
const lastUpperScratch = new Float64Array(3);
const lastPerimeterWeights = new Float64Array(4);
const lastRiseWeights = new Float64Array(4);
function cubicShoeWeights(t, out) {
  const squared = t * t;
  const cubed = squared * t;
  out[0] = -.5 * cubed + squared - .5 * t;
  out[1] = 1.5 * cubed - 2.5 * squared + 1;
  out[2] = -1.5 * cubed + 2 * squared + .5 * t;
  out[3] = .5 * cubed - .5 * squared;
  return out;
}

export { ShoeLast, shoeSideProgress, shoeSideSign }
