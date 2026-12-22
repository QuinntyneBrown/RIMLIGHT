// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { Color, Vector3 } from 'three'
import { clamp, damp, saturate } from '../match/math.js'

const impactFrameSeconds = .036;
const doubleFrameSeconds = .072;
const impactLongFrameSeconds = .1;
const impactCapacity = 4;
const impactWindowSeconds = 1.05;
function jitterSeed(index, seed) {
  const value = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
}
function jitter(time, seed) {
  const rounded = Math.floor(time);
  const value = time - rounded;
  const value2 = jitterSeed(rounded, seed);
  return value2 + (jitterSeed(rounded + 1, seed) - value2) * value * value * (3 - 2 * value);
}
class DecayingEffect {
  v = 0;
  hold = 0;
  rate = 6;
  set(value4, hold, rate) {
    if (!(value4 < this.v)) {
      this.v = value4;
      this.hold = hold;
      this.rate = 1 / Math.max(rate, .01);
    }
  }
  step(dt) {
    if (this.hold > 0) {
      this.hold -= dt;
      return;
    }
    this.v = Math.max(0, this.v - this.v * Math.min(1, dt * this.rate * 2.4) - dt * this.rate * .06);
  }
}
class ImpactSpring {
  constructor(stiffness, damping) {
    this.k = stiffness;
    this.c = damping;
  }
  x = 0;
  v = 0;
  hit(impulse) {
    this.v += impulse;
  }
  step(dt) {
    for (let index16 = 0; index16 < 2; index16++) {
      this.v += (-this.k * this.x - this.c * this.v) * dt * .5;
      this.x += this.v * dt * .5;
    }
  }
}
// Cap the spring step at 1/30 second and scale the camera kick so zero shake removes translation and roll while retaining 35 percent of the clamped field-of-view change.
class ScreenImpact {
  kick = {
    x: 0,
    y: 0,
    roll: 0,
    fov: 0
  };
  blur = new DecayingEffect();
  split = new DecayingEffect();
  white = new DecayingEffect();
  lines = new DecayingEffect();
  grey = new DecayingEffect();
  jx = new ImpactSpring(260, 17);
  jy = new ImpactSpring(260, 17);
  jr = new ImpactSpring(240, 16);
  jf = new ImpactSpring(150, 17);
  trauma = 0;
  clock = 0;
  focus = new Vector3(0, 1, 0);
  ndc = new Vector3();
  plan = [];
  planN = 0;
  planI = 0;
  planT = 0;
  now = null;
  fresh = false;
  bars = 0;
  glared = -9;
  tension = 0;
  wantTension = 0;
  constructor() {
    for (let index16 = 0; index16 < impactCapacity; index16++) {
      this.plan.push({
        color: new Color(),
        at: new Vector3(),
        star: -1,
        other: -1,
        negative: 0,
        secs: 0
      });
    }
  }
  at(worldX, worldY, worldZ) {
    this.focus.set(worldX, worldY, worldZ);
    return this;
  }
  shake(amount) {
    this.trauma = saturate(Math.max(this.trauma, amount) + Math.min(this.trauma, amount) * .35);
    return this;
  }
  shove(horizontalImpulse, verticalImpulse, rollImpulse = 0) {
    this.jx.hit(horizontalImpulse);
    this.jy.hit(verticalImpulse);
    this.jr.hit(rollImpulse);
    return this;
  }
  lens(amount) {
    this.jf.hit(amount);
    return this;
  }
  rush(x, y, z, w) {
    this.lens(-.34 * w);
    if (this.blur.v > .08 || this.lines.v > .1 || this.tension > .05 || this.planN > 0) {
      return this;
    }
    return this.at(x, y, z).radial(.12 * w, .03, .26).speedLines(.26 * w, .05, .24);
  }
  radial(x, y = .02, z = .3) {
    this.blur.set(x, y, z);
    return this;
  }
  aberration(first, second = .3) {
    this.split.set(first, .02, second);
    return this;
  }
  flash(first, second = .16) {
    this.white.set(first > .1 && !this.glare() ? .1 : first, 0, second);
    return this;
  }
  glare() {
    const value4 = this.clock - this.glared;
    if (value4 > .12 && value4 < impactWindowSeconds) {
      return false;
    }
    if (value4 >= impactWindowSeconds) {
      this.glared = this.clock;
    }
    return true;
  }
  hush() {
    this.glared = this.clock;
    return this;
  }
  speedLines(x, y = .08, z = .2) {
    this.lines.set(x, y, z);
    return this;
  }
  drain(x, y, z) {
    this.grey.set(x, y, z);
    return this;
  }
  strain(value4) {
    this.wantTension = Math.max(this.wantTension, value4);
    return this;
  }
  impact(x, y, z = -1, w = 0) {
    if (y < 0) {
      return this;
    }
    const value4 = this.planN > 0 && this.planT === 0 && this.planI === 0 ? this.plan[this.planN - 1] : null;
    const value5 = value4?.star === y && !value4.negative;
    const value6 = this.now?.star === y ? this.now : null;
    const maxValue = Math.max(w === 2 ? impactLongFrameSeconds : doubleFrameSeconds, value5 ? value4.secs : 0);
    const value7 = z >= 0 ? z : value5 ? value4.other : value6?.other ?? -1;
    const value8 = value5 && this.planN > 1;
    this.planN = this.planI = this.planT = 0;
    this.now = null;
    if (value8 || w > 0 && !value6 && this.glare()) {
      this.step(x, y, value7, 1, impactFrameSeconds);
    }
    this.step(x, y, value7, 0, maxValue);
    return this;
  }
  blackout(first, second) {
    if (second < 0) {
      return this;
    }
    if (this.planT > 0 || this.planN >= impactCapacity) {
      this.planN = 0;
    }
    if (!this.planN) {
      this.planI = this.planT = 0;
      this.now = null;
    }
    const value4 = this.planN ? this.plan[this.planN - 1] : null;
    this.step(first, second, value4?.star === second ? value4.other : -1, 1, doubleFrameSeconds);
    return this;
  }
  step(value4, star, other, negative, secs) {
    const value5 = this.plan[this.planN++];
    value5.color.copy(value4);
    value5.at.copy(this.focus);
    value5.star = star;
    value5.other = other;
    value5.negative = negative;
    value5.secs = secs;
  }
  update(dt, camera, options2, post, bars) {
    this.clock += dt;
    if (!(this.planN > 0)) {
      this.blur.step(dt);
      this.split.step(dt);
    }
    this.white.step(dt);
    this.lines.step(dt);
    this.grey.step(dt);
    const springStepSeconds = Math.min(dt, 1 / 30);
    this.jx.step(springStepSeconds);
    this.jy.step(springStepSeconds);
    this.jr.step(springStepSeconds);
    this.jf.step(springStepSeconds);
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    this.tension = damp(this.tension, this.wantTension, this.wantTension > this.tension ? 9 : 22, dt);
    this.wantTension = 0;
    const kick = this.kick;
    const shakeAmplitude = this.trauma * this.trauma * options2.shake;
    const noiseTime = this.clock * 21;
    kick.x = clamp(this.jx.x * options2.shake, -.4, .4) + shakeAmplitude * .17 * jitter(noiseTime, 1);
    kick.y = clamp(this.jy.x * options2.shake, -.4, .4) + shakeAmplitude * .14 * jitter(noiseTime, 2);
    kick.roll = clamp(this.jr.x * options2.shake, -.08, .08) + shakeAmplitude * .024 * jitter(noiseTime * .8, 3);
    kick.fov = clamp(this.jf.x, -.2, .2) * (.35 + .65 * options2.shake);
    this.ndc.copy(this.focus).project(camera);
    const isBeforeFarPlane = this.ndc.z < 1;
    post.radialX = isBeforeFarPlane ? clamp(this.ndc.x * .5 + .5, -.2, 1.2) : .5;
    post.radialY = isBeforeFarPlane ? clamp(this.ndc.y * .5 + .5, -.2, 1.2) : .5;
    const flashScale = .4 + .6 * options2.flash;
    post.radial = Math.max(post.radial, saturate(this.blur.v * flashScale + this.tension * .22));
    post.aberration = Math.max(post.aberration, this.split.v * flashScale);
    post.flash = Math.max(post.flash, this.white.v * options2.flash);
    post.lines = Math.max(this.lines.v, this.tension * .55) * (.3 + .7 * options2.flash);
    post.saturation *= 1 - this.grey.v * .92;
    post.impact = 0;
    post.invert = 0;
    this.fresh = false;
    if (this.planN > 0) {
      for (; this.planI < this.planN && this.planT >= this.plan[this.planI].secs - 1e-4;) {
        this.planT -= this.plan[this.planI++].secs;
        this.now = null;
      }
      if (this.planI >= this.planN) {
        this.planN = 0;
      } else if (options2.flash > .01) {
        const now = this.plan[this.planI];
        if (this.now !== now) {
          this.now = now;
          this.fresh = true;
        }
        post.impact = 1;
        post.invert = now.negative;
        post.impactColor.copy(now.color);
        post.radial = post.aberration = post.flash = 0;
      }
      this.planT += dt;
    }
    if (!post.impact) {
      this.now = null;
    }
    this.bars = damp(this.bars, bars, bars > this.bars ? 5 : 7, dt);
    if (this.bars > .001) {
      post.bars = Math.max(post.bars, this.bars);
    }
  }
  clear() {
    for (const item26 of [this.blur, this.split, this.white, this.lines, this.grey]) {
      item26.v = 0;
    }
    this.trauma = 0;
    this.planN = 0;
    this.now = null;
    this.tension = 0;
  }
}

export { ScreenImpact }
