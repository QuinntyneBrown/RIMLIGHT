// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { Color, DataTexture, DoubleSide, DynamicDrawUsage, FloatType, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, RGBAFormat, Vector3, Vector4 } from 'three'
import { effectClock, effectMaterial, subdividedStrip } from './effect-pool.js'
import ribbonFragment from '../shaders/ribbonFragment.glsl?raw'

const ribbonLimit = 26;
const ribbonPoints = 36;
const subdivisionsPerPoint = 3;
const ribbonSampleSeconds = 1 / 80;
var ribbonKinds = (value => {
  value[value.Stroke = 0] = "Stroke";
  value[value.Line = 1] = "Line";
  value[value.Wisp = 2] = "Wisp";
  value[value.Trick = 3] = "Trick";
  return value;
})(ribbonKinds || {});
const ribbonVertex = `
  in vec4 iA, iB, iC;               // row, head, count, life | colour, glow | width, style, seed, fade
  uniform highp sampler2D tPts; uniform vec4 uHead; uniform vec3 uFeet;
  out vec2 vUv; out float vLen, vVeil; flat out vec4 vB, vC;
  vec4 pt( int i ) {
    i = clamp( i, 0, int( iA.z ) - 1 );
    int c = int( iA.y ) - i; if ( c < 0 ) c += ${ribbonPoints};
    return texelFetch( tPts, ivec2( c, int( iA.x ) ), 0 );
  }
  void main() {
    vB = iB; vC = iC;
    float s = position.x * ( iA.z - 1.0 ); int i = int( floor( s ) ); float f = s - float( i );
    vec4 a = pt( i - 1 ), b = pt( i ), c = pt( i + 1 ), d = pt( i + 2 );
    vec3 p = 0.5 * ( 2.0 * b.xyz + ( c.xyz - a.xyz ) * f + ( 2.0 * a.xyz - 5.0 * b.xyz + 4.0 * c.xyz - d.xyz ) * f * f + ( 3.0 * ( b.xyz - c.xyz ) + d.xyz - a.xyz ) * f * f * f );
    vec3 t = 0.5 * ( ( c.xyz - a.xyz ) + 2.0 * ( 2.0 * a.xyz - 5.0 * b.xyz + 4.0 * c.xyz - d.xyz ) * f + 3.0 * ( 3.0 * ( b.xyz - c.xyz ) + d.xyz - a.xyz ) * f * f );
    float age = clamp( ( uT - mix( b.w, c.w, f ) ) / iA.w, 0.0, 1.0 );
    vec3 eye = cameraPosition - p; float dist = length( eye );
    vec3 side = cross( t, eye ); float sl = length( side );
    side = sl > 1e-5 ? side / sl : vec3( 0.0, 1.0, 0.0 );
    // Strokes never get thinner than about a pixel and a half: thin light must not shimmer.
    float px = dist / ( projectionMatrix[1][1] * uResolution.y * 0.5 );
    float w = max( iC.x, px * 1.5 );
    vUv = vec2( age, position.y ); vLen = s * 0.12; vVeil = 1.0;
    if ( uHead.w > 0.0 ) {
      // Whoever flies is what should be seen: what lies between him and the lens makes way, from head to foot.
      vec3 to = 0.5 * ( uHead.xyz + uFeet ) - cameraPosition, d = uFeet - uHead.xyz; float k = dot( to, to ) / max( dot( -eye, to ), 1e-3 );
      vec3 at = cameraPosition - eye * k - uHead.xyz;
      vVeil = 1.0 - uHead.w * smoothstep( 0.95, 1.02, k ) * ( 1.0 - smoothstep( 0.20, 0.58, length( at - d * clamp( dot( at, d ) / max( dot( d, d ), 1e-3 ), 0.0, 1.0 ) ) ) );
    }
    gl_Position = projectionMatrix * viewMatrix * vec4( p + side * w * position.y + eye / dist * 0.05, 1.0 );
  }`;
class RibbonTrail {
  constructor(row) {
    this.row = row;
  }
  open = false;
  used = false;
  head = 0;
  count = 0;
  life = .3;
  width = .05;
  glow = 1;
  fade = 1;
  style = 1;
  seed = 0;
  stamp = -1;
  color = new Color();
  end() {
    this.open = false;
  }
}
class Ribbons {
  mesh;
  head = new Vector4();
  feet = new Vector3();
  rows = [];
  pts = new Float32Array(ribbonLimit * ribbonPoints * 4);
  tex;
  data = new Float32Array(ribbonLimit * 12);
  buffer;
  geo = new InstancedBufferGeometry();
  dirty = false;
  constructor() {
    for (let index16 = 0; index16 < ribbonLimit; index16++) {
      this.rows.push(new RibbonTrail(index16));
    }
    this.tex = new DataTexture(this.pts, ribbonPoints, ribbonLimit, RGBAFormat, FloatType);
    this.tex.needsUpdate = true;
    const geometry = subdividedStrip((ribbonPoints - 1) * subdivisionsPerPoint);
    this.geo.index = geometry.index;
    this.geo.setAttribute("position", geometry.getAttribute("position"));
    this.buffer = new InstancedInterleavedBuffer(this.data, 12, 1);
    this.buffer.setUsage(DynamicDrawUsage);
    ["iA", "iB", "iC"].forEach((item28, index17) => this.geo.setAttribute(item28, new InterleavedBufferAttribute(this.buffer, 4, index17 * 4)));
    this.geo.instanceCount = 0;
    this.mesh = new Mesh(this.geo, effectMaterial(ribbonVertex, ribbonFragment, {
      tPts: {
        value: this.tex
      },
      uHead: {
        value: this.head
      },
      uFeet: {
        value: this.feet
      }
    }, DoubleSide));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 22;
    this.mesh.name = "ribbons";
  }
  open(style, value4, width, life, glow) {
    for (const row of this.rows) {
      if (!row.used) {
        row.used = row.open = true;
        row.head = -1;
        row.count = 0;
        row.stamp = -1;
        row.fade = 1;
        row.seed = Math.random();
        row.style = style;
        row.width = width;
        row.life = life;
        row.glow = glow;
        row.color.copy(value4);
        return row;
      }
    }
    return null;
  }
  push(x, y, z, w) {
    const value4 = effectClock.uT.value;
    if (x.count > 0 && value4 - x.stamp < ribbonSampleSeconds && x.count > 1) {
      this.write(x, y, z, w, value4);
      return;
    }
    x.head = (x.head + 1) % ribbonPoints;
    x.count = Math.min(ribbonPoints, x.count + 1);
    x.stamp = value4;
    this.write(x, y, z, w, value4);
    if (x.count === 1) {
      x.head = 1;
      x.count = 2;
      this.write(x, y, z, w, value4);
    }
  }
  write(value4, value5, value6, value7, value8) {
    const value9 = (value4.row * ribbonPoints + value4.head) * 4;
    this.pts[value9] = value5;
    this.pts[value9 + 1] = value6;
    this.pts[value9 + 2] = value7;
    this.pts[value9 + 3] = value8;
    this.dirty = true;
  }
  update(replaying) {
    const value4 = effectClock.uT.value;
    const data = this.data;
    const value5 = replaying ? .5 : 1;
    const value6 = replaying ? .4 : 1;
    let result2 = 0;
    for (const row of this.rows) {
      if (!row.used) {
        continue;
      }
      const value7 = row.count ? this.pts[(row.row * ribbonPoints + row.head) * 4 + 3] : value4;
      if (!row.open && value4 - value7 > row.life) {
        row.used = false;
        continue;
      }
      if (row.count < 2) {
        continue;
      }
      const value8 = result2 * 12;
      data[value8] = row.row;
      data[value8 + 1] = row.head;
      data[value8 + 2] = row.count;
      data[value8 + 3] = row.life * value5;
      data[value8 + 4] = row.color.r;
      data[value8 + 5] = row.color.g;
      data[value8 + 6] = row.color.b;
      data[value8 + 7] = row.glow * value6;
      data[value8 + 8] = row.width;
      data[value8 + 9] = row.style;
      data[value8 + 10] = row.seed;
      data[value8 + 11] = row.fade;
      result2++;
    }
    this.geo.instanceCount = result2;
    this.mesh.visible = result2 > 0;
    if (result2) {
      this.buffer.clearUpdateRanges();
      this.buffer.addUpdateRange(0, result2 * 12);
      this.buffer.needsUpdate = true;
      if (this.dirty) {
        this.tex.needsUpdate = true;
        this.dirty = false;
      }
    }
  }
  clear() {
    for (const row of this.rows) {
      row.used = row.open = false;
      row.count = 0;
    }
  }
  dispose() {
    this.geo.dispose();
    this.tex.dispose();
    this.mesh.material.dispose();
  }
}

export { Ribbons, ribbonKinds }
