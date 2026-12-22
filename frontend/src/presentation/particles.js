// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { EffectPool, effectClock, effectMaterial, effectQuad } from './effect-pool.js'
import { DoubleSide, Mesh } from 'three'
import particleVertex from '../shaders/particleVertex.glsl?raw'
import particleFragment from '../shaders/particleFragment.glsl?raw'

var particleKinds = (value => {
  value[value.Spark = 0] = "Spark";
  value[value.Star = 1] = "Star";
  value[value.Puff = 2] = "Puff";
  value[value.Chip = 3] = "Chip";
  value[value.Shard = 4] = "Shard";
  value[value.Dot = 5] = "Dot";
  value[value.Flame = 6] = "Flame";
  return value;
})(particleKinds || {});
// Pack timed motion, bounce and appearance into a ring buffer for the particle shader at order 23.
class Particles {
  mesh;
  pool;
  constructor(capacity = 640) {
    this.pool = new EffectPool(capacity, 20, ["iA", "iB", "iC", "iD", "iE"], effectQuad());
    this.mesh = new Mesh(this.pool.geometry, effectMaterial(particleVertex, particleFragment, {}, DoubleSide));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 23;
    this.mesh.name = "particles";
  }
  add(kind, x, y, z, vx, vy, vz, duration, size, color, glow, gravity, drag, spin = 0, bounce = .35, growth = 1, delaySeconds = 0) {
    const offset = this.pool.next(effectClock.uT.value + delaySeconds + duration);
    const data = this.pool.data;
    data[offset] = x;
    data[offset + 1] = y;
    data[offset + 2] = z;
    data[offset + 3] = effectClock.uT.value + delaySeconds;
    data[offset + 4] = vx;
    data[offset + 5] = vy;
    data[offset + 6] = vz;
    data[offset + 7] = duration;
    data[offset + 8] = color.r;
    data[offset + 9] = color.g;
    data[offset + 10] = color.b;
    data[offset + 11] = glow;
    data[offset + 12] = kind;
    data[offset + 13] = size;
    data[offset + 14] = Math.random();
    data[offset + 15] = spin;
    data[offset + 16] = gravity;
    data[offset + 17] = drag;
    data[offset + 18] = bounce;
    data[offset + 19] = growth;
  }
  update() {
    this.mesh.visible = this.pool.alive;
  }
  clear() {
    this.pool.clear();
  }
  dispose() {
    this.pool.dispose();
    this.mesh.material.dispose();
  }
}

export { Particles, particleKinds }
