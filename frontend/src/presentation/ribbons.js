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
// Keep up to 36 points per trail, overwriting the tip within 1/80 s and retaining closed rows for their full life even in replay.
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
    const strip = subdividedStrip((ribbonPoints - 1) * subdivisionsPerPoint);
    this.geo.index = strip.index;
    this.geo.setAttribute("position", strip.getAttribute("position"));
    this.buffer = new InstancedInterleavedBuffer(this.data, 12, 1);
    this.buffer.setUsage(DynamicDrawUsage);
    ["iA", "iB", "iC"].forEach((item26, index17) => this.geo.setAttribute(item26, new InterleavedBufferAttribute(this.buffer, 4, index17 * 4)));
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
  open(style, color, width, lifeSeconds, glow) {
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
        row.life = lifeSeconds;
        row.glow = glow;
        row.color.copy(color);
        return row;
      }
    }
    return null;
  }
  push(trail, x, y, z) {
    const now = effectClock.uT.value;
    if (trail.count > 0 && now - trail.stamp < ribbonSampleSeconds && trail.count > 1) {
      this.write(trail, x, y, z, now);
      return;
    }
    trail.head = (trail.head + 1) % ribbonPoints;
    trail.count = Math.min(ribbonPoints, trail.count + 1);
    trail.stamp = now;
    this.write(trail, x, y, z, now);
    if (trail.count === 1) {
      trail.head = 1;
      trail.count = 2;
      this.write(trail, x, y, z, now);
    }
  }
  write(trail, x, y, z, now) {
    const offset = (trail.row * ribbonPoints + trail.head) * 4;
    this.pts[offset] = x;
    this.pts[offset + 1] = y;
    this.pts[offset + 2] = z;
    this.pts[offset + 3] = now;
    this.dirty = true;
  }
  update(replaying) {
    const now = effectClock.uT.value;
    const data = this.data;
    const lifeScale = replaying ? .5 : 1;
    const glowScale = replaying ? .4 : 1;
    let count = 0;
    for (const row of this.rows) {
      if (!row.used) {
        continue;
      }
      const value4 = row.count ? this.pts[(row.row * ribbonPoints + row.head) * 4 + 3] : now;
      if (!row.open && now - value4 > row.life) {
        row.used = false;
        continue;
      }
      if (row.count < 2) {
        continue;
      }
      const value5 = count * 12;
      data[value5] = row.row;
      data[value5 + 1] = row.head;
      data[value5 + 2] = row.count;
      data[value5 + 3] = row.life * lifeScale;
      data[value5 + 4] = row.color.r;
      data[value5 + 5] = row.color.g;
      data[value5 + 6] = row.color.b;
      data[value5 + 7] = row.glow * glowScale;
      data[value5 + 8] = row.width;
      data[value5 + 9] = row.style;
      data[value5 + 10] = row.seed;
      data[value5 + 11] = row.fade;
      count++;
    }
    this.geo.instanceCount = count;
    this.mesh.visible = count > 0;
    if (count) {
      this.buffer.clearUpdateRanges();
      this.buffer.addUpdateRange(0, count * 12);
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
