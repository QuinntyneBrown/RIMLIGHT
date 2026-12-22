// Sample the torso along a tilted cross section. See issues 074.

import { distributeByDensity, mixBodyValue, sampleSurfaceRadii, smoothBodyFalloff, smoothBodyStep, smoothFieldMinimum, unitBodyValue } from './fields.js'
import { torsoAzimuth, torsoSection } from './neck.js'

const bodyFullTurn = Math.PI * 2;
// Blend lower torso rows toward their convex hull, interpolate radii across rows and wrapped columns and measure texture height along the front.
class TorsoSurface {
  constructor(body, detail) {
    this.b = body;
    this.cols = [20, 28, 40, 60][detail];
    this.rows = [22, 28, 38, 54][detail];
    this.T = distributeByDensity(this.rows, TorsoSurface.T0, 1, value5 => 1 + .5 * smoothBodyFalloff(value5, .8, .25));
    const ray = new Float64Array(6);
    const hipBlendY = body.y(.545);
    const blendRadius = .03 * body.h;
    const drapeField = (x, y, z) => y < hipBlendY ? smoothFieldMinimum(body.drape(x, y, z), body.legB(x, y, z), blendRadius) : body.drape(x, y, z);
    this.R = sampleSurfaceRadii(drapeField, this.rows, this.cols, (x, y, z) => this.ray(this.T[x], torsoAzimuth(y, this.cols), z), .1, .32, 1e-4);
    for (let index16 = 0; index16 <= this.rows; index16++) {
      if (this.T[index16] < .16) {
        this.span(index16, smoothBodyStep(.16, .02, this.T[index16]));
      }
    }
    this.V = new Float64Array(this.rows + 1);
    const stride = this.cols + 1;
    const previous = new Float64Array(3);
    const point = new Float64Array(3);
    const frontColumn = Math.round(this.cols / 4);
    for (let index17 = 0; index17 <= this.rows; index17++) {
      this.ray(this.T[index17], torsoAzimuth(frontColumn, this.cols), ray);
      const value4 = this.R[index17 * stride + frontColumn];
      for (let index18 = 0; index18 < 3; index18++) {
        point[index18] = ray[index18] + ray[index18 + 3] * value4;
      }
      if (index17) {
        this.V[index17] = this.V[index17 - 1] + (this.T[index17] < .5 ? point[1] - previous[1] : Math.hypot(point[0] - previous[0], point[1] - previous[1], point[2] - previous[2]));
      }
      previous.set(point);
    }
  }
  rows;
  cols;
  T;
  R;
  V;
  static T0 = -.22;
  span(row, strength) {
    const columns = this.cols;
    const rowStart = row * (columns + 1);
    const radii = this.R;
    const points = [];
    for (let index16 = 0; index16 < columns; index16++) {
      const value4 = torsoAzimuth(index16, columns);
      points.push([Math.sin(value4) * radii[rowStart + index16], Math.cos(value4) * radii[rowStart + index16], index16]);
    }
    let leftmost = 0;
    for (let index17 = 1; index17 < columns; index17++) {
      if (points[index17][0] < points[leftmost][0]) {
        leftmost = index17;
      }
    }
    const hull = [];
    let current = leftmost;
    do {
      hull.push(current);
      let result2 = (current + 1) % columns;
      for (let index18 = 0; index18 < columns; index18++) {
        if ((points[result2][0] - points[current][0]) * (points[index18][1] - points[current][1]) - (points[result2][1] - points[current][1]) * (points[index18][0] - points[current][0]) > 1e-12) {
          result2 = index18;
        }
      }
      current = result2;
    } while (current !== leftmost && hull.length <= columns);
    for (let index19 = 0; index19 < hull.length; index19++) {
      const point = points[hull[index19]];
      const point2 = points[hull[(index19 + 1) % hull.length]];
      for (let index20 = (point[2] + 1) % columns; index20 !== point2[2]; index20 = (index20 + 1) % columns) {
        const value5 = torsoAzimuth(index20, columns);
        const sine = Math.sin(value5);
        const cosine = Math.cos(value5);
        const value6 = point2[0] - point[0];
        const value7 = point2[1] - point[1];
        const ratio = (point[0] * value7 - point[1] * value6) / (sine * value7 - cosine * value6);
        if (ratio > radii[rowStart + index20]) {
          radii[rowStart + index20] = mixBodyValue(radii[rowStart + index20], ratio, strength);
        }
      }
    }
    radii[rowStart + columns] = radii[rowStart];
  }
  ray(level, angle, out) {
    const [originY, tilt] = torsoSection(this.b, level);
    const cosTilt = Math.cos(tilt);
    out[0] = 0;
    out[1] = originY;
    out[2] = -.006 * this.b.h * smoothBodyStep(.7, 1, level);
    out[3] = Math.sin(angle) * cosTilt;
    out[4] = Math.sin(tilt);
    out[5] = Math.cos(angle) * cosTilt;
  }
  tOf(y) {
    return (y - this.b.y(.5)) / (this.b.y(.752) - this.b.y(.5)) * .56;
  }
  get unit() {
    return (this.b.y(.752) - this.b.y(.5)) / .56;
  }
  where(x, y, z) {
    const angle = Math.atan2(x, z);
    const level = this.tOf(y);
    if (level <= .56) {
      return [level, angle];
    }
    const radius = Math.hypot(x, z);
    let low = .56;
    let high = 1;
    for (let index16 = 0; index16 < 11; index16++) {
      const ratio = (low + high) / 2;
      const [value4, value5] = torsoSection(this.b, ratio);
      if (value4 + radius * Math.tan(value5) < y) {
        low = ratio;
      } else {
        high = ratio;
      }
    }
    return [(low + high) / 2, angle];
  }
  seek(level) {
    const levels = this.T;
    const rowCount = this.rows;
    let middle = 0;
    let low = 0;
    let high = rowCount;
    for (; high - low > 1;) {
      middle = low + high >> 1;
      if (levels[middle] <= level) {
        low = middle;
      } else {
        high = middle;
      }
    }
    return [low, unitBodyValue((level - levels[low]) / (levels[low + 1] - levels[low]))];
  }
  r(level, angle) {
    const [row, rowMix] = this.seek(level);
    const stride = this.cols + 1;
    const column = ((angle + Math.PI / 2) / bodyFullTurn % 1 + 1) % 1 * this.cols;
    const leftColumn = Math.min(this.cols - 1, Math.floor(column));
    const colMix = column - leftColumn;
    const index16 = row * stride + leftColumn;
    return mixBodyValue(mixBodyValue(this.R[index16], this.R[index16 + 1], colMix), mixBodyValue(this.R[index16 + stride], this.R[index16 + stride + 1], colMix), rowMix);
  }
  v(level) {
    const [row, rowMix] = this.seek(level);
    return mixBodyValue(this.V[row], this.V[row + 1], rowMix);
  }
}

export { TorsoSurface, bodyFullTurn }
