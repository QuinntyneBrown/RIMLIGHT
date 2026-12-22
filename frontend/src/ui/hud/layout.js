// HUD elements, team score and marker positions. See issues 092.

import { athleteCount, ballModes, courtDimensions, gravityMetersPerSecondSquared } from '../../catalog/rules.js'
import { Vector3 } from 'three'

const flightSamples = [.12, .28, .46, .68, .92];
const forecastSeconds = [.18, .35];
const overlapArea = (first, second) => {
  const value = Math.min(first.x + first.w, second.x + second.w) - Math.max(first.x, second.x);
  const value2 = Math.min(first.y + first.h, second.y + second.h) - Math.max(first.y, second.y);
  if (value > 0 && value2 > 0) {
    return value * value2;
  }
  return 0;
};
const scratchBox = {
  x: 0,
  y: 0,
  w: 0,
  h: 0
};
const boundsAt = (x, y, width, height) => {
  scratchBox.x = x;
  scratchBox.y = y;
  scratchBox.w = width;
  scratchBox.h = height;
  return scratchBox;
};
class ScreenLayout {
  constructor(env) {
    this.env = env;
  }
  ball = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  ballOn = false;
  ballAt = {
    x: 0,
    y: 0
  };
  rims = [{
    x: 0,
    y: 0,
    w: 0,
    h: 0
  }, {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  }];
  head = Array.from({
    length: athleteCount
  }, () => ({
    x: 0,
    y: 0
  }));
  feet = Array.from({
    length: athleteCount
  }, () => ({
    x: 0,
    y: 0
  }));
  front = new Array(athleteCount).fill(false);
  ppm = new Array(athleteCount).fill(80);
  headV = Array.from({
    length: athleteCount
  }, () => ({
    x: 0,
    y: 0
  }));
  hoopV = [{
    x: 0,
    y: 0
  }, {
    x: 0,
    y: 0
  }];
  path = flightSamples.map(() => ({
    x: 0,
    y: 0,
    w: 0,
    h: 0
  }));
  w = new Vector3();
  p = {
    x: 0,
    y: 0
  };
  q = {
    x: 0,
    y: 0
  };
  update(scene, dt) {
    const {
      w: target,
      p: point,
      q: point2
    } = this;
    const state = scene.view;
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = (index16 === 0 ? 1 : -1) * courtDimensions.hoopX;
      const value5 = scene.project(target.set(value4, courtDimensions.rimY, 0), point) && scene.project(target.set(value4, courtDimensions.rimY + 1, 0), point2) ? Math.hypot(point.x - point2.x, point.y - point2.y) : 0;
      const point3 = this.rims[index16];
      const value6 = point3.x + point3.w / 2;
      const value7 = point3.y + point3.h / 2;
      this.set(point3, point.x - value5 * 1.05, point.y - value5 * 1.05, value5 * 2.1, value5 * 1.75);
      this.pace(this.hoopV[index16], point3.x + point3.w / 2 - value6, point3.y + point3.h / 2 - value7, dt);
    }
    for (let index17 = 0; index17 < athleteCount; index17++) {
      const point4 = state.athletes[index17];
      scene.bone(index17, "head", target);
      const value8 = target.y + .24;
      const point5 = this.head[index17];
      const value9 = point5.x;
      const value10 = point5.y;
      this.front[index17] = scene.project(target.setY(value8), point5);
      this.pace(this.headV[index17], point5.x - value9, point5.y - value10, dt);
      scene.project(target.set(point4.x, point4.y, point4.z), this.feet[index17]);
      this.ppm[index17] = Math.max(8, (this.feet[index17].y - this.head[index17].y) / Math.max(.6, value8 - point4.y));
    }
    this.ballOn = scene.project(scene.ballPos, this.ballAt);
    const ball = state.ball;
    scene.project(target.copy(scene.ballPos).setY(scene.ballPos.y + .5), point2);
    const maxValue = Math.max(6, Math.hypot(this.ballAt.x - point2.x, this.ballAt.y - point2.y) * 2);
    this.set(this.ball, this.ballAt.x - maxValue * .3, this.ballAt.y - maxValue * .3, maxValue * .6, maxValue * .6);
    const value11 = ball.mode === ballModes.Pass || ball.mode === ballModes.Shot || ball.mode === ballModes.Loose;
    const athlete = ball.owner >= 0 ? state.athletes[ball.owner] : null;
    flightSamples.forEach((item28, index18) => {
      if (value11) {
        target.set(ball.x + ball.vx * item28, Math.max(.12, ball.y + ball.vy * item28 - .5 * gravityMetersPerSecondSquared * item28 * item28), ball.z + ball.vz * item28);
      } else {
        if (athlete) {
          target.set(scene.ballPos.x + athlete.vx * item28 * .8, scene.ballPos.y, scene.ballPos.z + athlete.vz * item28 * .8);
        } else {
          target.copy(scene.ballPos);
        }
      }
      scene.project(target, point);
      this.set(this.path[index18], point.x - maxValue * .3, point.y - maxValue * .3, maxValue * .6, maxValue * .6);
    });
  }
  set(point, value4, value5, value6, value7) {
    point.x = value4;
    point.y = value5;
    point.w = value6;
    point.h = value7;
  }
  pace(point, y, z, w) {
    const value4 = this.env.w * .12;
    const minValue = Math.min(1, w * 14);
    if (!(w > 0) || Math.abs(y) > value4 || Math.abs(z) > value4) {
      point.x = point.y = 0;
      return;
    }
    point.x += (y / w - point.x) * minValue;
    point.y += (z / w - point.y) * minValue;
  }
  covers(value4) {
    return this.ballOn && overlapArea(value4, this.ball) > 0 || overlapArea(value4, this.rims[0]) > 0 || overlapArea(value4, this.rims[1]) > 0;
  }
  soon(point, second) {
    const point2 = this.headV[second];
    let result2 = 0;
    for (let index16 = 0; index16 < 2; index16++) {
      const rim = this.rims[index16];
      const point3 = this.hoopV[index16];
      if (rim.w > 0) {
        for (const forecastSecond of forecastSeconds) {
          if (overlapArea(boundsAt(point.x + (point2.x - point3.x) * forecastSecond, point.y + (point2.y - point3.y) * forecastSecond, point.w, point.h), rim) > 0) {
            result2 += .5;
          }
        }
      }
    }
    return result2;
  }
  cost(value4) {
    let result2 = 0;
    const maxValue = Math.max(1, value4.w * value4.h);
    if (this.ballOn && overlapArea(value4, this.ball) > 0) {
      result2 += 12;
    }
    for (let index16 = 0; index16 < this.path.length; index16++) {
      if (overlapArea(value4, this.path[index16]) > 0) {
        result2 += 7 - index16;
      }
    }
    for (const rim of this.rims) {
      if (rim.w > 0 && overlapArea(value4, rim) > 0) {
        result2 += 14;
      }
    }
    const {
      u: env
    } = this.env;
    if (overlapArea(value4, boundsAt(this.env.w / 2 - 380 * env, 0, 760 * env, 100 * env)) > 0) {
      result2 += 10;
    }
    for (let index17 = 0; index17 < athleteCount; index17++) {
      if (!this.front[index17]) {
        continue;
      }
      const value5 = this.ppm[index17];
      const value6 = overlapArea(value4, boundsAt(this.head[index17].x - value5 * .35, this.head[index17].y, value5 * .7, this.feet[index17].y - this.head[index17].y));
      result2 += value6 / maxValue * 9 + (value6 > 0 ? .35 : 0);
    }
    return result2;
  }
}

export { ScreenLayout, overlapArea }
