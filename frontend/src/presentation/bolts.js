// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { DoubleSide, DynamicDrawUsage, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, Vector3 } from 'three'
import { effectClock, effectMaterial, subdividedStrip } from './effect-pool.js'
import boltVertex from '../shaders/boltVertex.glsl?raw'
import boltFragment from '../shaders/boltFragment.glsl?raw'

const boltLimit = 20;
const boltSegments = 44;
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
    const geometry = subdividedStrip(boltSegments);
    this.geo.index = geometry.index;
    this.geo.setAttribute("position", geometry.getAttribute("position"));
    this.buffer = new InstancedInterleavedBuffer(this.data, 16, 1);
    this.buffer.setUsage(DynamicDrawUsage);
    ["iA", "iB", "iC", "iD"].forEach((item29, index17) => this.geo.setAttribute(item29, new InterleavedBufferAttribute(this.buffer, 4, index17 * 4)));
    this.geo.instanceCount = boltLimit;
    this.mesh = new Mesh(this.geo, effectMaterial(boltVertex, boltFragment, {}, DoubleSide));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 25;
    this.mesh.name = "bolts";
  }
  add(value4, value5, value6, value7, value8, value9, value10, value11, color, value12, value13 = .22, value14 = 0, value15 = 0) {
    const next = this.next;
    this.next = (next + 1) % boltLimit;
    const value16 = this.list[next];
    const data = this.data;
    const value17 = next * 16;
    const value18 = effectClock.uT.value + value15;
    value16.from.set(value4, value5, value6);
    value16.to.set(value7, value8, value9);
    value16.birth = value18;
    value16.until = value18 + value10;
    value16.athlete = -1;
    value16.bone = "";
    data[value17 + 3] = value18;
    data[value17 + 7] = value10;
    data[value17 + 8] = color.r;
    data[value17 + 9] = color.g;
    data[value17 + 10] = color.b;
    data[value17 + 11] = value12;
    data[value17 + 12] = value11;
    data[value17 + 13] = value13;
    data[value17 + 14] = Math.random();
    data[value17 + 15] = value14;
    return value16;
  }
  update() {
    const value4 = effectClock.uT.value;
    const data = this.data;
    let enabled2 = false;
    for (let index16 = 0; index16 < boltLimit; index16++) {
      const value5 = this.list[index16];
      if (value5.until < value4) {
        continue;
      }
      enabled2 = true;
      const value6 = index16 * 16;
      data[value6] = value5.from.x;
      data[value6 + 1] = value5.from.y;
      data[value6 + 2] = value5.from.z;
      data[value6 + 4] = value5.to.x;
      data[value6 + 5] = value5.to.y;
      data[value6 + 6] = value5.to.z;
    }
    this.mesh.visible = enabled2;
    if (enabled2) {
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
