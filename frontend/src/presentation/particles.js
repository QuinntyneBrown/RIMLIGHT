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
  add(kind, x, y, z, vx, vy, vz, duration, size, color, value4, value5, value6, value7 = 0, value8 = .35, value9 = 1, value10 = 0) {
    const value11 = this.pool.next(effectClock.uT.value + value10 + duration);
    const data = this.pool.data;
    data[value11] = x;
    data[value11 + 1] = y;
    data[value11 + 2] = z;
    data[value11 + 3] = effectClock.uT.value + value10;
    data[value11 + 4] = vx;
    data[value11 + 5] = vy;
    data[value11 + 6] = vz;
    data[value11 + 7] = duration;
    data[value11 + 8] = color.r;
    data[value11 + 9] = color.g;
    data[value11 + 10] = color.b;
    data[value11 + 11] = value4;
    data[value11 + 12] = kind;
    data[value11 + 13] = size;
    data[value11 + 14] = Math.random();
    data[value11 + 15] = value7;
    data[value11 + 16] = value5;
    data[value11 + 17] = value6;
    data[value11 + 18] = value8;
    data[value11 + 19] = value9;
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
