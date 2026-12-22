// Project soft contact shadows onto the court under both feet. See issues 076.

import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import { floorOverlays } from '../presentation/floor-overlays.js'
import contactShadowFragment from '../shaders/contactShadowFragment.glsl?raw'

const contactShadowHeight = .006;
const contactShadowVertex = `
  uniform vec4 uBox;
  varying vec2 vAt;
  void main() {
    vAt = uBox.xy + position.xz * uBox.zw;
    vec3 w = vec3( vAt.x, ${contactShadowHeight}, vAt.y );
    vec4 near = projectionMatrix * viewMatrix * vec4( w + normalize( cameraPosition - w ) * 0.02, 1.0 );
    gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
    gl_Position.z = near.z / near.w * gl_Position.w;
  }`;
class ContactShadow {
  constructor(rig) {
    this.rig = rig;
    const bufferGeometry = new BufferGeometry();
    bufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), 3));
    bufferGeometry.setIndex([0, 2, 1, 1, 2, 3]);
    this.body.x = rig.dims.H / 1.9;
    this.mesh = new Mesh(bufferGeometry, new ShaderMaterial({
      uniforms: {
        uBox: {
          value: this.box
        },
        uSole: {
          value: this.sole
        },
        uRise: {
          value: this.rise
        },
        uMass: {
          value: this.mass
        },
        uBody: {
          value: this.body
        }
      },
      vertexShader: contactShadowVertex,
      fragmentShader: contactShadowFragment,
      transparent: true,
      depthWrite: false
    }));
    this.mesh.name = "contact";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    floorOverlays.add(this.mesh);
  }
  mesh;
  box = new Vector4();
  sole = [new Vector4(), new Vector4()];
  rise = new Vector4();
  mass = new Vector4();
  body = new Vector2();
  p = new Vector3();
  update() {
    const {
      rig: {
        bones: value4,
        dims: value5
      },
      p: point,
      box,
      sole,
      rise,
      mass,
      body
    } = this;
    const value6 = body.x;
    let ratio = 1 / 0;
    let ratio2 = -1 / 0;
    let ratio3 = 1 / 0;
    let ratio4 = -1 / 0;
    let ratio5 = 1 / 0;
    for (let index16 = 0; index16 < 2; index16++) {
      const point2 = sole[index16];
      point.set(0, -value5.ankleH, -.049 * value6).applyMatrix4((index16 ? value4.footR : value4.footL).matrixWorld);
      point2.x = point.x;
      point2.y = point.z;
      const value7 = point.y;
      point.set(0, value5.toeDrop - value5.ankleH, .036 * value6).applyMatrix4((index16 ? value4.toeR : value4.toeL).matrixWorld);
      point2.z = point.x;
      point2.w = point.z;
      if (index16) {
        rise.z = value7;
        rise.w = point.y;
      } else {
        rise.x = value7;
        rise.y = point.y;
      }
      ratio5 = Math.min(ratio5, value7, point.y);
      ratio = Math.min(ratio, point2.x, point2.z);
      ratio2 = Math.max(ratio2, point2.x, point2.z);
      ratio3 = Math.min(ratio3, point2.y, point2.w);
      ratio4 = Math.max(ratio4, point2.y, point2.w);
    }
    point.setFromMatrixPosition(value4.hips.matrixWorld);
    mass.set(point.x, point.y / value6, point.z, 0);
    body.y = Math.max(0, Math.min(ratio5, point.y - .35 * value6));
    const value8 = (.62 + .44 * body.y) * value6;
    if (point.y < .75 * value6) {
      ratio = Math.min(ratio, point.x);
      ratio2 = Math.max(ratio2, point.x);
      ratio3 = Math.min(ratio3, point.z);
      ratio4 = Math.max(ratio4, point.z);
    }
    box.set((ratio + ratio2) / 2, (ratio3 + ratio4) / 2, (ratio2 - ratio) / 2 + value8, (ratio4 - ratio3) / 2 + value8);
  }
  dispose() {
    floorOverlays.delete(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export { ContactShadow }
