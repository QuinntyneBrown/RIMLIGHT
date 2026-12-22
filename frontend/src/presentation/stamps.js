// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { EffectPool, effectClock, effectMaterial, effectQuad, randomBetween } from './effect-pool.js'
import { Mesh } from 'three'
import { floorOverlays } from './floor-overlays.js'
import stampVertex from '../shaders/stampVertex.glsl?raw'
import stampFragment from '../shaders/stampFragment.glsl?raw'

var stampKinds = (value => {
  value[value.Shock = 0] = "Shock";
  value[value.Dust = 1] = "Dust";
  value[value.Crack = 2] = "Crack";
  value[value.Scuff = 3] = "Scuff";
  value[value.Burst = 4] = "Burst";
  value[value.Slash = 5] = "Slash";
  value[value.Glint = 6] = "Glint";
  value[value.Net = 7] = "Net";
  value[value.Glow = 8] = "Glow";
  value[value.Hatch = 9] = "Hatch";
  value[value.Arc = 10] = "Arc";
  value[value.Splat = 11] = "Splat";
  return value;
})(stampKinds || {});
const floorStamp = 0;
const faceStamp = 1;
class Stamps {
  floor;
  face;
  pools;
  material = effectMaterial(stampVertex, stampFragment);
  constructor(capacity = 72) {
    const value4 = effectQuad();
    this.pools = [floorStamp, faceStamp].map(() => new EffectPool(capacity, 20, ["iA", "iB", "iC", "iD", "iE"], value4));
    const apply3 = (x, renderOrder, name) => {
      const mesh = new Mesh(this.pools[x].geometry, this.material);
      mesh.frustumCulled = false;
      mesh.renderOrder = renderOrder;
      mesh.name = name;
      return mesh;
    };
    this.floor = apply3(floorStamp, 9, "floor-stamps");
    floorOverlays.add(this.floor);
    this.face = apply3(faceStamp, 20, "stamps");
  }
  add(kind, layer, x, y, z, duration, startSize, endSize, color, brightness, softness = 0, rotation = randomBetween(0, 6.283), shape = 3, delay = 0, weight = .25) {
    const iterator = this.pools[layer];
    const value4 = iterator.next(effectClock.uT.value + delay + duration);
    const data = iterator.data;
    data[value4] = x;
    data[value4 + 1] = layer === floorStamp ? Math.max(y, .012) : y;
    data[value4 + 2] = z;
    data[value4 + 3] = effectClock.uT.value + delay;
    data[value4 + 4] = duration;
    data[value4 + 5] = startSize;
    data[value4 + 6] = endSize;
    data[value4 + 7] = rotation;
    data[value4 + 8] = color.r;
    data[value4 + 9] = color.g;
    data[value4 + 10] = color.b;
    data[value4 + 11] = brightness;
    data[value4 + 12] = kind;
    data[value4 + 13] = layer;
    data[value4 + 14] = Math.random();
    data[value4 + 15] = softness;
    data[value4 + 16] = weight;
    data[value4 + 17] = 0;
    data[value4 + 18] = 0;
    data[value4 + 19] = shape;
  }
  update() {
    this.floor.visible = this.pools[floorStamp].alive;
    this.face.visible = this.pools[faceStamp].alive;
  }
  clear() {
    for (const pool of this.pools) {
      pool.clear();
    }
  }
  dispose() {
    floorOverlays.delete(this.floor);
    for (const pool of this.pools) {
      pool.dispose();
    }
    this.material.dispose();
  }
}

export { Stamps, faceStamp, floorStamp, stampKinds }
