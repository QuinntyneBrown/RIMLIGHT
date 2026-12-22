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
// Pool floor marks at order 9 with a 0.012 m height minimum and billboards at order 20 with signed depth offsets.
class Stamps {
  floor;
  face;
  pools;
  material = effectMaterial(stampVertex, stampFragment);
  constructor(capacity = 72) {
    const quad = effectQuad();
    this.pools = [floorStamp, faceStamp].map(() => new EffectPool(capacity, 20, ["iA", "iB", "iC", "iD", "iE"], quad));
    const createMesh = (x, renderOrder, name) => {
      const mesh = new Mesh(this.pools[x].geometry, this.material);
      mesh.frustumCulled = false;
      mesh.renderOrder = renderOrder;
      mesh.name = name;
      return mesh;
    };
    this.floor = createMesh(floorStamp, 9, "floor-stamps");
    floorOverlays.add(this.floor);
    this.face = createMesh(faceStamp, 20, "stamps");
  }
  add(kind, layer, x, y, z, duration, startSize, endSize, color, brightness, softness = 0, rotation = randomBetween(0, 6.283), shape = 3, delay = 0, weight = .25) {
    const pool = this.pools[layer];
    const offset = pool.next(effectClock.uT.value + delay + duration);
    const data = pool.data;
    data[offset] = x;
    data[offset + 1] = layer === floorStamp ? Math.max(y, .012) : y;
    data[offset + 2] = z;
    data[offset + 3] = effectClock.uT.value + delay;
    data[offset + 4] = duration;
    data[offset + 5] = startSize;
    data[offset + 6] = endSize;
    data[offset + 7] = rotation;
    data[offset + 8] = color.r;
    data[offset + 9] = color.g;
    data[offset + 10] = color.b;
    data[offset + 11] = brightness;
    data[offset + 12] = kind;
    data[offset + 13] = layer;
    data[offset + 14] = Math.random();
    data[offset + 15] = softness;
    data[offset + 16] = weight;
    data[offset + 17] = 0;
    data[offset + 18] = 0;
    data[offset + 19] = shape;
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
