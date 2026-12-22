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
// Project heads with a 0.24 m offset, feet, rims and the ball into screen space and estimate future overlaps so labels can avoid play as the camera moves.
class ScreenLayout {
  constructor(hud) {
    this.env = hud;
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
      w: worldPoint,
      p: projectedPoint,
      q: projectedOffset
    } = this;
    const state = scene.view;
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = (index16 === 0 ? 1 : -1) * courtDimensions.hoopX;
      const value5 = scene.project(worldPoint.set(value4, courtDimensions.rimY, 0), projectedPoint) && scene.project(worldPoint.set(value4, courtDimensions.rimY + 1, 0), projectedOffset) ? Math.hypot(projectedPoint.x - projectedOffset.x, projectedPoint.y - projectedOffset.y) : 0;
      const point = this.rims[index16];
      const value6 = point.x + point.w / 2;
      const value7 = point.y + point.h / 2;
      this.set(point, projectedPoint.x - value5 * 1.05, projectedPoint.y - value5 * 1.05, value5 * 2.1, value5 * 1.75);
      this.pace(this.hoopV[index16], point.x + point.w / 2 - value6, point.y + point.h / 2 - value7, dt);
    }
    for (let index17 = 0; index17 < athleteCount; index17++) {
      const point2 = state.athletes[index17];
      scene.bone(index17, "head", worldPoint);
      const value8 = worldPoint.y + .24;
      const point3 = this.head[index17];
      const value9 = point3.x;
      const value10 = point3.y;
      this.front[index17] = scene.project(worldPoint.setY(value8), point3);
      this.pace(this.headV[index17], point3.x - value9, point3.y - value10, dt);
      scene.project(worldPoint.set(point2.x, point2.y, point2.z), this.feet[index17]);
      this.ppm[index17] = Math.max(8, (this.feet[index17].y - this.head[index17].y) / Math.max(.6, value8 - point2.y));
    }
    this.ballOn = scene.project(scene.ballPos, this.ballAt);
    const ball = state.ball;
    scene.project(worldPoint.copy(scene.ballPos).setY(scene.ballPos.y + .5), projectedOffset);
    const ballPixelsPerMeter = Math.max(6, Math.hypot(this.ballAt.x - projectedOffset.x, this.ballAt.y - projectedOffset.y) * 2);
    this.set(this.ball, this.ballAt.x - ballPixelsPerMeter * .3, this.ballAt.y - ballPixelsPerMeter * .3, ballPixelsPerMeter * .6, ballPixelsPerMeter * .6);
    const useBallVelocity = ball.mode === ballModes.Pass || ball.mode === ballModes.Shot || ball.mode === ballModes.Loose;
    const owner = ball.owner >= 0 ? state.athletes[ball.owner] : null;
    flightSamples.forEach((item26, index18) => {
      if (useBallVelocity) {
        worldPoint.set(ball.x + ball.vx * item26, Math.max(.12, ball.y + ball.vy * item26 - .5 * gravityMetersPerSecondSquared * item26 * item26), ball.z + ball.vz * item26);
      } else {
        if (owner) {
          worldPoint.set(scene.ballPos.x + owner.vx * item26 * .8, scene.ballPos.y, scene.ballPos.z + owner.vz * item26 * .8);
        } else {
          worldPoint.copy(scene.ballPos);
        }
      }
      scene.project(worldPoint, projectedPoint);
      this.set(this.path[index18], projectedPoint.x - ballPixelsPerMeter * .3, projectedPoint.y - ballPixelsPerMeter * .3, ballPixelsPerMeter * .6, ballPixelsPerMeter * .6);
    });
  }
  set(rect, left, top, width, height) {
    rect.x = left;
    rect.y = top;
    rect.w = width;
    rect.h = height;
  }
  pace(velocity, deltaX, deltaY, deltaSeconds) {
    const jumpThreshold = this.env.w * .12;
    const blend = Math.min(1, deltaSeconds * 14);
    if (!(deltaSeconds > 0) || Math.abs(deltaX) > jumpThreshold || Math.abs(deltaY) > jumpThreshold) {
      velocity.x = velocity.y = 0;
      return;
    }
    velocity.x += (deltaX / deltaSeconds - velocity.x) * blend;
    velocity.y += (deltaY / deltaSeconds - velocity.y) * blend;
  }
  covers(rect) {
    return this.ballOn && overlapArea(rect, this.ball) > 0 || overlapArea(rect, this.rims[0]) > 0 || overlapArea(rect, this.rims[1]) > 0;
  }
  soon(rect, athleteIndex) {
    const headVelocity = this.headV[athleteIndex];
    let overlapPenalty = 0;
    for (let index16 = 0; index16 < 2; index16++) {
      const rim = this.rims[index16];
      const point = this.hoopV[index16];
      if (rim.w > 0) {
        for (const forecastSecond of forecastSeconds) {
          if (overlapArea(boundsAt(rect.x + (headVelocity.x - point.x) * forecastSecond, rect.y + (headVelocity.y - point.y) * forecastSecond, rect.w, rect.h), rim) > 0) {
            overlapPenalty += .5;
          }
        }
      }
    }
    return overlapPenalty;
  }
  cost(rect) {
    let penalty = 0;
    const area = Math.max(1, rect.w * rect.h);
    if (this.ballOn && overlapArea(rect, this.ball) > 0) {
      penalty += 12;
    }
    for (let index16 = 0; index16 < this.path.length; index16++) {
      if (overlapArea(rect, this.path[index16]) > 0) {
        penalty += 7 - index16;
      }
    }
    for (const rim of this.rims) {
      if (rim.w > 0 && overlapArea(rect, rim) > 0) {
        penalty += 14;
      }
    }
    const {
      u: hudScale
    } = this.env;
    if (overlapArea(rect, boundsAt(this.env.w / 2 - 380 * hudScale, 0, 760 * hudScale, 100 * hudScale)) > 0) {
      penalty += 10;
    }
    for (let index17 = 0; index17 < athleteCount; index17++) {
      if (!this.front[index17]) {
        continue;
      }
      const value4 = this.ppm[index17];
      const value5 = overlapArea(rect, boundsAt(this.head[index17].x - value4 * .35, this.head[index17].y, value4 * .7, this.feet[index17].y - this.head[index17].y));
      penalty += value5 / area * 9 + (value5 > 0 ? .35 : 0);
    }
    return penalty;
  }
}

export { ScreenLayout, overlapArea }
