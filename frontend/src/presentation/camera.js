// Framing presets, transforms and camera controller. See issues 089.

import { PerspectiveCamera, Vector3 } from 'three'
import { DampedSpring, defaultCameraPose } from './spring.js'
import { cinematicDuration, cinematicMixSeconds, copyCameraPose, dunkEmphasis, framingCapacity, initialFraming, minimumCameraHeight, radiansPerDegree, smootherStep, stillCamera } from './lens.js'
import { athleteCount } from '../catalog/rules.js'
import { attackYaw, solveBaseline } from './baseline.js'
import { angleDelta, clamp, damp, lerp, saturate, smoothstep, wrapAngle } from '../match/math.js'
import { dunkRiseByTier } from '../catalog/moves.js'
import { collectSubjects, trackAction } from './tracking.js'
import { solveSideline } from './framing.js'
import { blendShot, followReplay, openingShot, winningShot } from './cinematics.js'

// Create a match camera controller with the viewport aspect ratio and independent framing and transition state.
function createMatchCamera(aspect) {
  return new MatchCamera(aspect);
}
// Predict the focus from the match view, fit athletes, ball and hoops, then blend camera changes over 0.8 seconds before applying shake, keeping input yaw separate during Baseline turns.
class MatchCamera {
  camera;
  focus = new Vector3();
  landmark = new Vector3(15, 7, -24);
  stickYaw = Math.PI;
  distance = "normal";
  _mode = "playmaker";
  aspect;
  qx = new DampedSpring();
  qy = new DampedSpring();
  qz = new DampedSpring();
  px = new DampedSpring();
  py = new DampedSpring();
  pz = new DampedSpring();
  lens = new DampedSpring();
  lean = 0;
  dir = 1;
  hx = 0;
  hz = 0;
  lead = .5;
  half = 0;
  running = 0;
  want = new Float32Array(6);
  must = new Float32Array(6);
  hoops = new Float32Array(2);
  cols = Array.from({
    length: framingCapacity
  }, () => ({
    x: 0,
    z: 0,
    low: 0,
    high: 2,
    wide: .3,
    want: 0,
    must: 0
  }));
  n = 0;
  feet = 1;
  open = 0;
  eyes = [initialFraming(), initialFraming()];
  eye = initialFraming();
  stage = 0;
  stageK = 0;
  stageT = 0;
  star = -1;
  foe = -1;
  ringK = .33;
  ring = .33;
  night = 0;
  nightT = 0;
  hit = new DampedSpring();
  hitT = 0;
  turn = new DampedSpring();
  bx = new DampedSpring();
  bz = new DampedSpring();
  attack = 1;
  attackT = 0;
  flipStick = Math.PI;
  heldX = 0;
  heldZ = 0;
  stX = 0;
  stZ = 0;
  aside = new DampedSpring();
  zSide = 1;
  back = new DampedSpring();
  cur = defaultCameraPose();
  from = defaultCameraPose();
  out = defaultCameraPose();
  mix = 1;
  mixDur = .7;
  cine = null;
  cineT = 0;
  cineSubject = -1;
  cineFresh = false;
  cx = new DampedSpring();
  cy = new DampedSpring();
  cz = new DampedSpring();
  gaze = new DampedSpring();
  fan = new DampedSpring();
  blame = new Float64Array(13);
  near3 = new Vector3();
  aim = [new DampedSpring(), new DampedSpring(), new DampedSpring()];
  faces = Array.from({
    length: athleteCount
  }, () => new Vector3());
  script = null;
  trail = [];
  heads = [];
  lane = [];
  near = 0;
  hand = new DampedSpring();
  spot = new Vector3();
  brow = new Vector3();
  post = new Vector3();
  ready = false;
  seen = new Float32Array(12);
  constructor(aspect) {
    this.aspect = aspect;
    this.camera = new PerspectiveCamera(40, aspect, .2, 700);
    this.camera.rotation.order = "YXZ";
  }
  get mode() {
    return this._mode;
  }
  set mode(value4) {
    if (value4 !== this._mode) {
      this._mode = value4;
      this.beginMix(.8);
      this.stickYaw = value4 === "baseline" ? attackYaw(this, this.attack) : Math.PI;
      this.flipStick = this.stickYaw;
      this.ready = false;
    }
  }
  get progress() {
    if (this.cine) {
      return saturate(this.cineT / cinematicDuration[this.cine]);
    }
    return 1;
  }
  resize(aspect) {
    this.aspect = aspect;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
  beginMix(duration) {
    copyCameraPose(this.from, this.cur);
    this.mix = 0;
    this.mixDur = duration;
  }
  play(intensity2, duration, star, opponent = -1, ringWeight = .33) {
    this.stageK = intensity2;
    this.stageT = duration;
    this.star = star;
    this.foe = opponent;
    this.ringK = ringWeight;
  }
  onEvent(event, scene) {
    switch (event.type) {
      case "dunkStart":
        {
          const value4 = clamp(Math.round(event.v * 5), 1, 5);
          if (value4 >= 3) {
            this.play(dunkEmphasis[value4 - 3], dunkRiseByTier[value4].contact + .2, event.a);
          } else {
            if (this.star === event.a) {
              this.stageT = 0;
            }
          }
          break;
        }
      case "lob":
        this.play(.8, 1.35, event.b);
        break;
      case "dunk":
      case "oop":
        if (this.stage > .2) {
          this.stageT = Math.max(this.stageT, (scene.view.athletes[event.a].big ?? 0) > .7 ? 1.3 : .9);
        }
        break;
      case "intercept":
      case "steal":
      case "dunkMiss":
        this.stageT = Math.min(this.stageT, .05);
        break;
      case "block":
        if (event.k === 1) {
          this.play(.85, .75, event.a, event.b, .5);
        } else {
          this.stageT = Math.min(this.stageT, .05);
        }
        break;
      case "ankles":
        if (event.a >= 0) {
          this.play(lerp(.3, .8, smoothstep(.4, .65, event.v)), .75, event.a, event.b, .8);
        }
        break;
      case "trick":
        {
          const {
            chain
          } = scene.view.athletes[event.a];
          if (chain >= 5 && this.stageT < .6) {
            this.play(chain >= 7 ? .7 : .45, .8, event.a, -1, .8);
          }
          break;
        }
      case "poster":
        this.hitT = .3;
        if (this.stageK > 0 && this.stageT > 0) {
          this.stageK = 1;
        }
        break;
      case "lightsOut":
      case "special":
        this.nightT = 1.2;
        this.star = event.a;
        break;
      case "win":
        this.play(.8, 1.4, scene.view.scorer);
        break;
    }
  }
  sy = 0;
  cyw = 0;
  sp = 0;
  cp = 0;
  u = 0;
  w = 0;
  d = 0;
  u0 = new Float64Array(framingCapacity);
  u1 = new Float64Array(framingCapacity);
  w0 = new Float64Array(framingCapacity);
  w1 = new Float64Array(framingCapacity);
  ask = new Float64Array(framingCapacity);
  bid = new Float64Array(framingCapacity);
  setCinematic(mode, subject = -1, plan) {
    if (mode === this.cine && subject === this.cineSubject) {
      return;
    }
    const previousCinematic = this.cine;
    this.cine = mode;
    this.cineT = 0;
    this.cineSubject = subject;
    this.script = plan ?? null;
    if (mode) {
      this.star = subject;
      this.cineFresh = true;
      if (mode === "win" && !previousCinematic) {
        this.beginMix(cinematicMixSeconds);
      } else {
        this.mix = 1;
      }
    } else {
      if (previousCinematic === "intro") {
        this.mix = 1;
      } else {
        this.beginMix(.75);
        this.ready = false;
      }
    }
  }
  update(dt, scene, kick) {
    if (dt > 0) {
      this.cineT += dt;
    }
    const reset = this.cut(scene) || !this.ready;
    this.ready = true;
    trackAction(this, dt, scene, reset);
    collectSubjects(this, dt, scene, reset);
    if (this._mode === "baseline") {
      solveBaseline(this, dt, scene, reset);
    } else {
      solveSideline(this, dt, scene, reset);
      this.stickYaw = Math.PI;
    }
    if (reset) {
      this.focus.set(this.hx, 0, this.hz);
    } else {
      this.focus.set(damp(this.focus.x, this.hx, 4, dt), 0, damp(this.focus.z, this.hz, 4, dt));
    }
    const outputPose = this.out;
    copyCameraPose(outputPose, this.cur);
    outputPose.fov *= 1 - .07 * this.hit.x;
    if (this.cine === "intro") {
      openingShot(this, outputPose, this.cur);
    } else {
      if (this.cine === "replay") {
        followReplay(this, outputPose, scene, dt);
      } else {
        if (this.cine === "win") {
          winningShot(this, outputPose, scene, dt);
        }
      }
    }
    if (this.mix < 1) {
      this.mix = Math.min(1, this.mix + dt / this.mixDur);
      const value4 = smootherStep(this.mix);
      const point = this.from;
      if (this.cine) {
        blendShot(this, outputPose, point, value4);
      } else {
        outputPose.x = lerp(point.x, outputPose.x, value4);
        outputPose.y = lerp(point.y, outputPose.y, value4);
        outputPose.z = lerp(point.z, outputPose.z, value4);
        outputPose.fov = lerp(point.fov, outputPose.fov, value4);
        outputPose.yaw = point.yaw + angleDelta(point.yaw, outputPose.yaw) * value4;
        outputPose.pitch = lerp(point.pitch, outputPose.pitch, value4);
        outputPose.roll = lerp(point.roll, outputPose.roll, value4);
      }
    }
    this.write(outputPose, kick);
    if (this.cine) {
      copyCameraPose(this.cur, outputPose);
    }
  }
  cut(scene) {
    let maxManhattanDistance = 0;
    scene.view.athletes.forEach((point, index16) => {
      maxManhattanDistance = Math.max(maxManhattanDistance, Math.abs(point.x - this.seen[index16 * 2]) + Math.abs(point.z - this.seen[index16 * 2 + 1]));
      this.seen[index16 * 2] = point.x;
      this.seen[index16 * 2 + 1] = point.z;
    });
    return maxManhattanDistance > 3.5;
  }
  write(pose, kick) {
    const camera = this.camera;
    const cosYaw = Math.cos(pose.yaw);
    const sinYaw = Math.sin(pose.yaw);
    camera.position.set(pose.x - cosYaw * kick.x, Math.max(Math.min(pose.y, minimumCameraHeight), pose.y + kick.y), pose.z + sinYaw * kick.x);
    camera.rotation.set(pose.pitch, wrapAngle(pose.yaw + Math.PI), pose.roll + kick.roll);
    camera.fov = clamp(pose.fov * (1 + kick.fov / (37 * radiansPerDegree)), 12, 80);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
  snap(scene) {
    this.ready = false;
    this.mix = 1;
    this.stageT = this.nightT = this.hitT = 0;
    this.update(0, scene, stillCamera);
  }
}

export { createMatchCamera }
