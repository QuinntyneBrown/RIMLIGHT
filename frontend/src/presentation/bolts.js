// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { DoubleSide, DynamicDrawUsage, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, Vector3 } from 'three'
import { effectClock, effectMaterial, subdividedStrip } from './effect-pool.js'
import boltVertex from '../shaders/boltVertex.glsl?raw'
import boltFragment from '../shaders/boltFragment.glsl?raw'

const boltLimit = 20;
const boltSegments = 44;
// Reuse 20 lightning strips, detaching old bone references and updating endpoints through expiry.
class Bolts {
  mesh;
  list = [];
  data = new Float32Array(boltLimit * 16);
  buffer;
  geo = new InstancedBufferGeometry();
  next = 0;
  constructor() {
    for (let index16 = 0; index16 < boltLimit; index16++) {
      this.list.push({
        from: new Vector3(),
        to: new Vector3(),
        until: -1,
        birth: 1e9,
        athlete: -1,
        bone: ""
      });
      this.data[index16 * 16 + 3] = 1e9;
    }
    const strip = subdividedStrip(boltSegments);
    this.geo.index = strip.index;
    this.geo.setAttribute("position", strip.getAttribute("position"));
    this.buffer = new InstancedInterleavedBuffer(this.data, 16, 1);
    this.buffer.setUsage(DynamicDrawUsage);
    ["iA", "iB", "iC", "iD"].forEach((item26, index17) => this.geo.setAttribute(item26, new InterleavedBufferAttribute(this.buffer, 4, index17 * 4)));
    this.geo.instanceCount = boltLimit;
    this.mesh = new Mesh(this.geo, effectMaterial(boltVertex, boltFragment, {}, DoubleSide));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 25;
    this.mesh.name = "bolts";
  }
  add(fromX, fromY, fromZ, toX, toY, toZ, lifeSeconds, width, color, glow, sway = .22, sag = 0, delaySeconds = 0) {
    const slot = this.next;
    this.next = (slot + 1) % boltLimit;
    const bolt = this.list[slot];
    const data = this.data;
    const offset = slot * 16;
    const birth = effectClock.uT.value + delaySeconds;
    bolt.from.set(fromX, fromY, fromZ);
    bolt.to.set(toX, toY, toZ);
    bolt.birth = birth;
    bolt.until = birth + lifeSeconds;
    bolt.athlete = -1;
    bolt.bone = "";
    data[offset + 3] = birth;
    data[offset + 7] = lifeSeconds;
    data[offset + 8] = color.r;
    data[offset + 9] = color.g;
    data[offset + 10] = color.b;
    data[offset + 11] = glow;
    data[offset + 12] = width;
    data[offset + 13] = sway;
    data[offset + 14] = Math.random();
    data[offset + 15] = sag;
    return bolt;
  }
  update() {
    const now = effectClock.uT.value;
    const data = this.data;
    let hasBolts = false;
    for (let index16 = 0; index16 < boltLimit; index16++) {
      const value4 = this.list[index16];
      if (value4.until < now) {
        continue;
      }
      hasBolts = true;
      const value5 = index16 * 16;
      data[value5] = value4.from.x;
      data[value5 + 1] = value4.from.y;
      data[value5 + 2] = value4.from.z;
      data[value5 + 4] = value4.to.x;
      data[value5 + 5] = value4.to.y;
      data[value5 + 6] = value4.to.z;
    }
    this.mesh.visible = hasBolts;
    if (hasBolts) {
      this.buffer.needsUpdate = true;
    }
  }
  clear() {
    for (let index16 = 0; index16 < boltLimit; index16++) {
      this.list[index16].until = -1;
      this.data[index16 * 16 + 3] = 1e9;
    }
    this.buffer.needsUpdate = true;
  }
  dispose() {
    this.geo.dispose();
    this.mesh.material.dispose();
  }
}

export { Bolts }
