// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { MathUtils, Matrix4, Vector2, Vector3 } from 'three'
import { athleteCount, courtDimensions } from '../catalog/rules.js'
import { clamp } from '../match/math.js'

const subjectJoints = ["head", "fingL", "fingR", "toeL", "toeR", "footL", "footR", "hips", "shinL", "shinR"];
const rivalJoints = ["head", "hips", "fingL", "fingR"];
const cropOffsets = [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2];
const portraitHalfFov = Math.tan(MathUtils.degToRad(46) / 2);
const subjectWidth = .8;
const subjectHeight = .83;
const hoopProximity = 3.4;
// Frame the impact at 46 degrees, reusing the angle for the same athlete and clamping each hit coordinate to 0.1–0.9.
class HighlightArtist {
  cast;
  ball;
  pts = Array.from({
    length: subjectJoints.length + rivalJoints.length + 8
  }, () => new Vector3());
  n = 0;
  eye = new Vector3();
  mid = new Vector3();
  q = new Vector3();
  ring = new Vector3();
  fore = new Vector3();
  right = new Vector3();
  up = new Vector3();
  fit = new Matrix4();
  axes = new Matrix4();
  from = 0;
  x0 = 0;
  x1 = 0;
  y0 = 0;
  y1 = 0;
  span = new Vector2();
  constructor(scene) {
    this.cast = scene.children.filter(entry => entry.name === "athlete").slice(-athleteCount);
    this.ball = scene.children.filter(entry => entry.name === "ball").pop() ?? null;
  }
  lamp(athleteId) {
    return this.cast[athleteId]?.getObjectByName("body")?.material.userData.toon?.shared ?? null;
  }
  look(eye) {
    this.fore.copy(this.mid).sub(eye).normalize();
    this.right.set(-this.fore.z, 0, this.fore.x).normalize();
    this.up.crossVectors(this.right, this.fore);
  }
  see(point) {
    const relative = this.q.copy(point).sub(this.eye);
    const depth = Math.max(.3, relative.dot(this.fore));
    return relative.set(relative.dot(this.right) / depth, relative.dot(this.up) / depth, depth);
  }
  frame(count) {
    this.x0 = this.y0 = 99;
    this.x1 = this.y1 = -99;
    for (let index16 = 0; index16 < count; index16++) {
      const {
        x: value4,
        y: value5
      } = this.see(this.pts[index16]);
      this.x0 = Math.min(this.x0, value4);
      this.x1 = Math.max(this.x1, value4);
      this.y0 = Math.min(this.y0, value5);
      this.y1 = Math.max(this.y1, value5);
    }
  }
  compose(panel, match, starId, otherId, hitPoint, reuseAngle) {
    const view = match.view;
    const star = view.athletes[starId];
    const side = star.x < 0 ? -1 : 1;
    const camera = panel.camera;
    const {
      pts: points,
      ring: rim,
      mid: midpoint,
      eye
    } = this;
    panel.star = this.cast[starId] ?? null;
    panel.other = otherId >= 0 ? this.cast[otherId] ?? null : null;
    panel.side = side;
    panel.night = view.lightsTeam >= 0 ? 1 : 0;
    if (!panel.star) {
      return;
    }
    this.n = 0;
    for (const subjectJoint of subjectJoints) {
      match.bone(starId, subjectJoint, points[this.n++]);
    }
    points[0].y += .24;
    const starPointCount = this.n;
    rim.set(courtDimensions.hoopX * side, courtDimensions.rimY, 0);
    const includeHoop = hitPoint.y > 2 && Math.hypot(star.x - rim.x, star.z) < hoopProximity;
    if (includeHoop) {
      for (const item26 of [-1, 1]) {
        points[this.n++].set(rim.x - .26 * side, rim.y - .3, .26 * item26);
        points[this.n++].set(courtDimensions.boardX * side, courtDimensions.boardY0 + .7, .6 * item26);
      }
    }
    const otherStart = this.n;
    if (panel.other) {
      for (const rivalJoint of rivalJoints) {
        match.bone(otherId, rivalJoint, points[this.n++]);
      }
      points[otherStart].y += .2;
    }
    const includeBall = this.ball && match.ballPos.distanceTo(points[7]) < 2.4;
    panel.ball = includeBall ? this.ball : null;
    if (includeBall) {
      points[this.n++].copy(match.ballPos);
    }
    midpoint.set(0, 0, 0);
    let minY = 99;
    let maxY = -99;
    let minX = 99;
    let maxX = -99;
    let minZ = 99;
    let maxZ = -99;
    for (let index16 = 0; index16 < this.n; index16++) {
      const point = points[index16];
      minY = Math.min(minY, point.y);
      maxY = Math.max(maxY, point.y);
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minZ = Math.min(minZ, point.z);
      maxZ = Math.max(maxZ, point.z);
    }
    midpoint.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    const mainEye = match.camera.position;
    const baseAngle = Math.atan2(mainEye.z - midpoint.z, mainEye.x - midpoint.x);
    const hips = points[7];
    const rimSide = Math.sign((rim.x - hips.x) * -(midpoint.z - mainEye.z) + (rim.z - hips.z) * (midpoint.x - mainEye.x));
    const eyeHeight = clamp(minY + .25, .5, 1.5);
    let bestScore = -99;
    if (!reuseAngle) {
      for (const cropOffset of cropOffsets) {
        eye.set(midpoint.x + Math.cos(baseAngle + cropOffset) * 4.2, eyeHeight, midpoint.z + Math.sin(baseAngle + cropOffset) * 4.2);
        this.look(eye);
        this.frame(starPointCount);
        const maxValue = Math.max(.1, this.y1 - this.y0);
        const ratio = (this.x1 - this.x0) / maxValue;
        let result2 = Math.min(ratio, .95) * 1.1 - Math.abs(cropOffset) * .55 + .35 * clamp((Math.sin(star.yaw) * (eye.x - star.x) + Math.cos(star.yaw) * (eye.z - star.z)) / 4.2, -1, .5);
        const point2 = this.see(points[0]);
        const value4 = point2.x;
        const value5 = point2.y;
        const point3 = this.see(hips);
        const value6 = point3.x;
        const value7 = value6 - value4;
        const value8 = point3.y - value5;
        const apply3 = value11 => {
          const {
            x: value12,
            y: value13
          } = this.see(value11);
          const value14 = clamp(((value12 - value4) * value7 + (value13 - value5) * value8) / (value7 * value7 + value8 * value8 + 1e-6), 0, 1);
          return Math.hypot(value12 - value4 - value7 * value14, value13 - value5 - value8 * value14) / maxValue;
        };
        if (includeHoop) {
          result2 += 2.4 * Math.min(apply3(rim), .42);
          if (eye.x * side > courtDimensions.boardX - .4) {
            result2 -= .9;
          }
          const value9 = this.see(rim).x;
          if (rimSide && Math.sign(value9 - value6) !== rimSide && Math.abs(value9 - value6) > .06) {
            result2 -= .5;
          }
        }
        if (panel.other) {
          result2 += 1.6 * Math.min((apply3(points[otherStart]) + apply3(points[otherStart + 1])) / 2, .38);
        }
        if (result2 > bestScore) {
          bestScore = result2;
          this.from = baseAngle + cropOffset;
        }
      }
    }
    let distance = 4.2;
    const tanHalfFovX = portraitHalfFov * match.camera.aspect;
    const cosYaw = Math.cos(this.from);
    const sinYaw = Math.sin(this.from);
    for (let index17 = 0; index17 < 2; index17++) {
      eye.set(midpoint.x + cosYaw * distance, eyeHeight, midpoint.z + sinYaw * distance);
      this.look(eye);
      this.frame(this.n);
      distance = clamp(distance * Math.max((this.x1 - this.x0) / (2 * tanHalfFovX * subjectWidth), (this.y1 - this.y0) / (2 * portraitHalfFov * subjectHeight)), 2.7, 9);
    }
    eye.set(midpoint.x + cosYaw * distance, eyeHeight, midpoint.z + sinYaw * distance);
    this.look(eye);
    const roll = includeHoop ? .09 * Math.sign(this.see(rim).x - this.see(hips).x) : .04;
    camera.position.copy(eye);
    this.fore.negate();
    camera.quaternion.setFromRotationMatrix(this.axes.makeBasis(this.right, this.up, this.fore));
    this.fore.negate();
    camera.rotateZ(roll);
    camera.aspect = match.camera.aspect;
    camera.fov = 46;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    let left = 9;
    let right = -9;
    let bottom = 9;
    let top = -9;
    for (let index18 = 0; index18 < this.n; index18++) {
      const point4 = this.q.copy(points[index18]).project(camera);
      left = Math.min(left, point4.x);
      right = Math.max(right, point4.x);
      bottom = Math.min(bottom, point4.y);
      top = Math.max(top, point4.y);
    }
    const zoom = clamp(Math.min(2 * subjectWidth / (right - left), 2 * subjectHeight / (top - bottom)), .4, 1.8);
    this.fit.set(zoom, 0, 0, -zoom * (left + right) / 2, 0, zoom, 0, -.05 - zoom * (bottom + top) / 2, 0, 0, 1, 0, 0, 0, 0, 1);
    camera.projectionMatrix.premultiply(this.fit);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    this.span.set(1, 0);
    for (let index19 = 0; index19 < starPointCount; index19++) {
      const value10 = this.q.copy(points[index19]).project(camera).x * .5 + .5;
      this.span.x = Math.min(this.span.x, value10);
      this.span.y = Math.max(this.span.y, value10);
    }
    const projectedHit = this.q.copy(hitPoint).project(camera);
    panel.hit.set(clamp(projectedHit.x * .5 + .5, .1, .9), clamp(projectedHit.y * .5 + .5, .1, .9));
    panel.rest.length = 0;
    const hipDepth = this.see(hips).z;
    this.cast.forEach((item27, index20) => {
      if (index20 !== starId && index20 !== otherId && this.see(this.mid.copy(item27.position).setY(item27.position.y + 1)).z > hipDepth * .95) {
        panel.rest.push(item27);
      }
    });
  }
}

export { HighlightArtist }
