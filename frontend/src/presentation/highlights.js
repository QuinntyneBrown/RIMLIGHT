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
    const target = this.q.copy(point).sub(this.eye);
    const maxValue = Math.max(.3, target.dot(this.fore));
    return target.set(target.dot(this.right) / maxValue, target.dot(this.up) / maxValue, maxValue);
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
  compose(value4, value5, value6, value7, value8, value9) {
    const state = value5.view;
    const point = state.athletes[value6];
    const value10 = point.x < 0 ? -1 : 1;
    const mesh = value4.camera;
    const {
      pts,
      ring,
      mid,
      eye
    } = this;
    value4.star = this.cast[value6] ?? null;
    value4.other = value7 >= 0 ? this.cast[value7] ?? null : null;
    value4.side = value10;
    value4.night = state.lightsTeam >= 0 ? 1 : 0;
    if (!value4.star) {
      return;
    }
    this.n = 0;
    for (const subjectJoint of subjectJoints) {
      value5.bone(value6, subjectJoint, pts[this.n++]);
    }
    pts[0].y += .24;
    const value11 = this.n;
    ring.set(courtDimensions.hoopX * value10, courtDimensions.rimY, 0);
    const value12 = value8.y > 2 && Math.hypot(point.x - ring.x, point.z) < hoopProximity;
    if (value12) {
      for (const item28 of [-1, 1]) {
        pts[this.n++].set(ring.x - .26 * value10, ring.y - .3, .26 * item28);
        pts[this.n++].set(courtDimensions.boardX * value10, courtDimensions.boardY0 + .7, .6 * item28);
      }
    }
    const value13 = this.n;
    if (value4.other) {
      for (const rivalJoint of rivalJoints) {
        value5.bone(value7, rivalJoint, pts[this.n++]);
      }
      pts[value13].y += .2;
    }
    const value14 = this.ball && value5.ballPos.distanceTo(pts[7]) < 2.4;
    value4.ball = value14 ? this.ball : null;
    if (value14) {
      pts[this.n++].copy(value5.ballPos);
    }
    mid.set(0, 0, 0);
    let result2 = 99;
    let result3 = -99;
    let result4 = 99;
    let result5 = -99;
    let result6 = 99;
    let result7 = -99;
    for (let index16 = 0; index16 < this.n; index16++) {
      const point2 = pts[index16];
      result2 = Math.min(result2, point2.y);
      result3 = Math.max(result3, point2.y);
      result4 = Math.min(result4, point2.x);
      result5 = Math.max(result5, point2.x);
      result6 = Math.min(result6, point2.z);
      result7 = Math.max(result7, point2.z);
    }
    mid.set((result4 + result5) / 2, (result2 + result3) / 2, (result6 + result7) / 2);
    const point3 = value5.camera.position;
    const angle = Math.atan2(point3.z - mid.z, point3.x - mid.x);
    const point4 = pts[7];
    const value15 = Math.sign((ring.x - point4.x) * -(mid.z - point3.z) + (ring.z - point4.z) * (mid.x - point3.x));
    const value16 = clamp(result2 + .25, .5, 1.5);
    let result8 = -99;
    if (!value9) {
      for (const cropOffset of cropOffsets) {
        eye.set(mid.x + Math.cos(angle + cropOffset) * 4.2, value16, mid.z + Math.sin(angle + cropOffset) * 4.2);
        this.look(eye);
        this.frame(value11);
        const maxValue = Math.max(.1, this.y1 - this.y0);
        const ratio = (this.x1 - this.x0) / maxValue;
        let result9 = Math.min(ratio, .95) * 1.1 - Math.abs(cropOffset) * .55 + .35 * clamp((Math.sin(point.yaw) * (eye.x - point.x) + Math.cos(point.yaw) * (eye.z - point.z)) / 4.2, -1, .5);
        const point5 = this.see(pts[0]);
        const value17 = point5.x;
        const value18 = point5.y;
        const point6 = this.see(point4);
        const value19 = point6.x;
        const value20 = value19 - value17;
        const value21 = point6.y - value18;
        const apply3 = value28 => {
          const {
            x: value29,
            y: value30
          } = this.see(value28);
          const value31 = clamp(((value29 - value17) * value20 + (value30 - value18) * value21) / (value20 * value20 + value21 * value21 + 1e-6), 0, 1);
          return Math.hypot(value29 - value17 - value20 * value31, value30 - value18 - value21 * value31) / maxValue;
        };
        if (value12) {
          result9 += 2.4 * Math.min(apply3(ring), .42);
          if (eye.x * value10 > courtDimensions.boardX - .4) {
            result9 -= .9;
          }
          const value22 = this.see(ring).x;
          if (value15 && Math.sign(value22 - value19) !== value15 && Math.abs(value22 - value19) > .06) {
            result9 -= .5;
          }
        }
        if (value4.other) {
          result9 += 1.6 * Math.min((apply3(pts[value13]) + apply3(pts[value13 + 1])) / 2, .38);
        }
        if (result9 > result8) {
          result8 = result9;
          this.from = angle + cropOffset;
        }
      }
    }
    let result10 = 4.2;
    const value23 = portraitHalfFov * value5.camera.aspect;
    const cosine = Math.cos(this.from);
    const sine = Math.sin(this.from);
    for (let index17 = 0; index17 < 2; index17++) {
      eye.set(mid.x + cosine * result10, value16, mid.z + sine * result10);
      this.look(eye);
      this.frame(this.n);
      result10 = clamp(result10 * Math.max((this.x1 - this.x0) / (2 * value23 * subjectWidth), (this.y1 - this.y0) / (2 * portraitHalfFov * subjectHeight)), 2.7, 9);
    }
    eye.set(mid.x + cosine * result10, value16, mid.z + sine * result10);
    this.look(eye);
    const value24 = value12 ? .09 * Math.sign(this.see(ring).x - this.see(point4).x) : .04;
    mesh.position.copy(eye);
    this.fore.negate();
    mesh.quaternion.setFromRotationMatrix(this.axes.makeBasis(this.right, this.up, this.fore));
    this.fore.negate();
    mesh.rotateZ(value24);
    mesh.aspect = value5.camera.aspect;
    mesh.fov = 46;
    mesh.updateProjectionMatrix();
    mesh.updateMatrixWorld(true);
    mesh.matrixWorldInverse.copy(mesh.matrixWorld).invert();
    let result11 = 9;
    let result12 = -9;
    let result13 = 9;
    let result14 = -9;
    for (let index18 = 0; index18 < this.n; index18++) {
      const point7 = this.q.copy(pts[index18]).project(mesh);
      result11 = Math.min(result11, point7.x);
      result12 = Math.max(result12, point7.x);
      result13 = Math.min(result13, point7.y);
      result14 = Math.max(result14, point7.y);
    }
    const value25 = clamp(Math.min(2 * subjectWidth / (result12 - result11), 2 * subjectHeight / (result14 - result13)), .4, 1.8);
    this.fit.set(value25, 0, 0, -value25 * (result11 + result12) / 2, 0, value25, 0, -.05 - value25 * (result13 + result14) / 2, 0, 0, 1, 0, 0, 0, 0, 1);
    mesh.projectionMatrix.premultiply(this.fit);
    mesh.projectionMatrixInverse.copy(mesh.projectionMatrix).invert();
    this.span.set(1, 0);
    for (let index19 = 0; index19 < value11; index19++) {
      const value26 = this.q.copy(pts[index19]).project(mesh).x * .5 + .5;
      this.span.x = Math.min(this.span.x, value26);
      this.span.y = Math.max(this.span.y, value26);
    }
    const point8 = this.q.copy(value8).project(mesh);
    value4.hit.set(clamp(point8.x * .5 + .5, .1, .9), clamp(point8.y * .5 + .5, .1, .9));
    value4.rest.length = 0;
    const value27 = this.see(point4).z;
    this.cast.forEach((item29, index20) => {
      if (index20 !== value6 && index20 !== value7 && this.see(this.mid.copy(item29.position).setY(item29.position.y + 1)).z > value27 * .95) {
        value4.rest.push(item29);
      }
    });
  }
}

export { HighlightArtist }
