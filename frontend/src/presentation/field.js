// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { courtDimensions } from '../catalog/rules.js'
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedBufferGeometry, Mesh, Vector4 } from 'three'
import { effectClock, effectMaterial, effectQuad } from './effect-pool.js'
import waveFragment from '../shaders/waveFragment.glsl?raw'
import curtainFragment from '../shaders/curtainFragment.glsl?raw'
import rainFragment from '../shaders/rainFragment.glsl?raw'

const fieldBoundX = courtDimensions.boundX + .6;
const fieldBoundZ = courtDimensions.boundZ + .6;
const waveVertex = `
  out vec2 vW;
  void main() {
    vec3 w = vec3( position.x * ${fieldBoundX.toFixed(2)}, 0.014, -position.y * ${fieldBoundZ.toFixed(2)} ); vW = w.xz;
    vec4 clip = projectionMatrix * viewMatrix * vec4( w, 1.0 );
    vec4 cn = projectionMatrix * viewMatrix * vec4( w + normalize( cameraPosition - w ) * 0.03, 1.0 );
    clip.z = cn.z / cn.w * clip.w; gl_Position = clip;
  }`;
const curtainVertex = `
  uniform vec4 uWave; out vec2 vP; out float vT;
  void main() {
    float t = uT - uWave.z; vT = t;
    if ( t < 0.0 || t > 1.4 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
    float R = uWave.w * t * ( 1.0 + t * 0.35 ), a = position.x * 6.2831853;
    float jag = n11( ( a > 3.14159265 ? a - 6.2831853 : a ) * 9.0 + 40.0 ) * 0.9 + n11( ( a > 3.14159265 ? a - 6.2831853 : a ) * 31.0 + 80.0 ) * 0.5;
    R -= jag * min( R * 0.12, 0.7 );
    float h = 0.55 + 0.9 * h11( floor( a * 23.0 ) );
    vec3 w = vec3( uWave.x + cos( a ) * R, ( position.y * 0.5 + 0.5 ) * h * smoothstep( 0.0, 0.25, t ), uWave.y + sin( a ) * R );
    vP = vec2( position.x * 260.0, position.y * 0.5 + 0.5 );
    if ( abs( w.x ) > ${fieldBoundX.toFixed(2)} || abs( w.z ) > ${fieldBoundZ.toFixed(2)} ) w.y = 0.0;
    gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
  }`;
const emberVertex = `
  uniform float uAmount, uRise; uniform vec4 uHeart; uniform float uCount;
  out vec2 vP; flat out float vK; flat out float vH;
  void main() {
    float id = float( gl_InstanceID ); float a = h11( id * 1.37 + 3.0 ), b = h11( id * 2.11 + 9.0 ), c = h11( id * 3.71 + 1.0 );
    float life = 2.6 + c * 2.6, t = uT / life + a, cyc = floor( t ), f = fract( t );
    float r1 = h11( cyc * 7.1 + id ), r2 = h11( cyc * 3.3 + id * 1.9 );
    vec3 p = vec3( ( r1 * 2.0 - 1.0 ) * ${fieldBoundX.toFixed(2)}, 0.0, ( r2 * 2.0 - 1.0 ) * ${fieldBoundZ.toFixed(2)} );
    // A third of them gathers around whoever keeps the lights off.
    if ( b < 0.34 ) p.xz = uHeart.xy + ( vec2( r1, r2 ) * 2.0 - 1.0 ) * 2.4;
    // Sparks go up. Snow is the same thing on its way down.
    p.y = uRise < 0.0 ? ( 1.0 - f ) * ( 3.2 + c * 2.4 ) : f * ( 1.6 + c * 2.6 ) * uRise;
    p.x += sin( uT * ( 0.8 + a ) + id ) * 0.35 * f; p.z += cos( uT * ( 0.7 + b ) + id * 2.0 ) * 0.35 * f;
    vP = position.xy; vK = smoothstep( 0.0, 0.12, f ) * smoothstep( 1.0, 0.45, f ) * step( id, uAmount * uCount ); vH = h11( id + floor( uT * 11.0 ) );
    vec4 v = viewMatrix * vec4( p, 1.0 );
    float px = -v.z / ( projectionMatrix[1][1] * uResolution.y * 0.5 );
    v.xy += position.xy * max( ( 0.012 + 0.016 * c ) * ( uRise < 0.0 ? 1.3 : 1.0 - f * 0.5 ), px * 1.1 );
    gl_Position = vK > 0.0 ? projectionMatrix * v : vec4( 2.0, 2.0, 2.0, 1.0 );
  }`;
const emberFragment = `
  in vec2 vP; flat in float vK; flat in float vH; uniform vec3 uEmberColor; uniform float uAmount;
  void main() {
    float d = abs( vP.x ) + abs( vP.y ) - 0.9;
    float body = cover( d ), core = cover( d + 0.45 );
    float k = vK * ( 0.45 + 0.75 * vH ) * min( 1.0, uAmount * 2.0 );
    outColor = vec4( ( uEmberColor * body * 1.6 + hot( uEmberColor ) * core * 3.0 ) * k, body * 0.5 * k );
  }`;
const rainVertex = `
  uniform float uRain, uCount; out vec2 vP; flat out float vK; flat out float vKind; flat out float vTone;
  void main() {
    float id = float( gl_InstanceID ), a = h11( id * 1.93 + 5.0 ), b = h11( id * 2.77 + 2.0 );
    int k8 = gl_InstanceID % 8; vKind = k8 < 4 ? 0.0 : k8 < 6 ? 1.0 : 2.0;
    vP = position.xy; vTone = b;
    float H = 10.0, speed = vKind > 1.5 ? 1.1 + 0.9 * b : 8.0 + 6.0 * b;
    if ( vKind > 0.5 && vKind < 1.5 ) speed = 17.0;       // rings live for 0.6 s
    float t = uT * speed / H + a, cyc = floor( t ), f = fract( t );
    vec2 at = vec2( h11( cyc * 5.3 + id ), h11( cyc * 2.9 + id * 1.7 ) ) * 2.0 - 1.0;
    vec3 p = vec3( at.x * ${fieldBoundX.toFixed(2)}, H * ( 1.0 - f ), at.y * ${fieldBoundZ.toFixed(2)} );
    float born = step( id, uRain * uCount );
    vec4 v;
    if ( vKind < 0.5 ) {
      v = viewMatrix * vec4( p, 1.0 );
      vec4 up = viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 );
      float px = -v.z / ( projectionMatrix[1][1] * uResolution.y * 0.5 );
      v.xy += up.xy * position.y * ( 0.30 + 0.45 * b ) + vec2( position.x * max( 0.012 + 0.008 * b, px * 1.6 ), 0.0 );
      vK = born * smoothstep( 0.0, 0.1, f );
    } else if ( vKind < 1.5 ) {
      float r = 0.06 + f * 0.42;
      vec3 q = vec3( p.x + position.x * r, 0.02, p.z - position.y * r );
      v = viewMatrix * vec4( q + normalize( cameraPosition - q ) * 0.03, 1.0 );
      vK = born * ( 1.0 - f );
    } else {
      // A flake turns about two axes; edge on it is a line, face on it catches the light.
      float spin = uT * ( 2.0 + 3.0 * a ) + id, roll = uT * ( 0.8 + b ) + id * 2.0;
      p.x += sin( uT * 0.9 + id ) * 0.5; p.z += cos( uT * 0.7 + id * 1.3 ) * 0.4;
      v = viewMatrix * vec4( p, 1.0 );
      vec2 e = position.xy * vec2( cos( spin ), 1.0 ) * ( 0.045 + 0.04 * a );
      float cr = cos( roll ), sr = sin( roll );
      v.xy += mat2( cr, sr, -sr, cr ) * e;
      vTone = 0.35 + 0.65 * abs( cos( spin ) ) + ( gl_InstanceID % 3 == 0 ? 2.0 : 0.0 );
      vK = born * smoothstep( 0.0, 0.06, f ) * smoothstep( 1.0, 0.94, f );
    }
    // Nothing falls right in front of the lens.
    vK *= smoothstep( 3.0, 5.5, -v.z );
    gl_Position = vK > 0.004 ? projectionMatrix * v : vec4( 2.0, 2.0, 2.0, 1.0 );
  }`;
const emberCount = 220;
const rainCount = 880;
let PowerField = class {
  group = new Group();
  wave = {
    value: new Vector4(0, 0, -99, 13)
  };
  brk = {
    value: new Vector4(0, 0, -99, 1.1)
  };
  waveColor = {
    value: new Color()
  };
  breakColor = {
    value: new Color()
  };
  emberColor = {
    value: new Color()
  };
  rainColor = {
    value: new Color()
  };
  amount = {
    value: 0
  };
  rise = {
    value: 1
  };
  rainK = {
    value: 0
  };
  heart = {
    value: new Vector4()
  };
  floor;
  curtain;
  embers;
  rain;
  owned = [];
  constructor() {
    const geometry = effectQuad();
    const apply3 = (x, y, renderOrder, name) => {
      const mesh = new Mesh(x, y);
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.renderOrder = renderOrder;
      mesh.name = name;
      this.group.add(mesh);
      this.owned.push(y, x);
      return mesh;
    };
    this.floor = apply3(geometry, effectMaterial(waveVertex, waveFragment, {
      uWave: this.wave,
      uBreak: this.brk,
      uWaveColor: this.waveColor,
      uBreakColor: this.breakColor
    }), 6, "wave");
    const bufferGeometry = new BufferGeometry();
    const value4 = 260;
    const float32Array = new Float32Array((value4 + 1) * 6);
    const items = [];
    for (let index16 = 0; index16 <= value4; index16++) {
      if (float32Array.set([index16 / value4, -1, 0, index16 / value4, 1, 0], index16 * 6), index16 < value4) {
        const value5 = index16 * 2;
        items.push(value5, value5 + 2, value5 + 1, value5 + 1, value5 + 2, value5 + 3);
      }
    }
    bufferGeometry.setAttribute("position", new BufferAttribute(float32Array, 3));
    bufferGeometry.setIndex(items);
    this.curtain = apply3(bufferGeometry, effectMaterial(curtainVertex, curtainFragment, {
      uWave: this.wave,
      uWaveColor: this.waveColor
    }, DoubleSide), 21, "curtain");
    const apply4 = instanceCount => {
      const instancedBufferGeometry = new InstancedBufferGeometry();
      instancedBufferGeometry.index = geometry.index;
      instancedBufferGeometry.setAttribute("position", geometry.getAttribute("position"));
      instancedBufferGeometry.instanceCount = instanceCount;
      return instancedBufferGeometry;
    };
    this.embers = apply3(apply4(emberCount), effectMaterial(emberVertex, emberFragment, {
      uAmount: this.amount,
      uRise: this.rise,
      uHeart: this.heart,
      uCount: {
        value: emberCount
      },
      uEmberColor: this.emberColor
    }), 19, "embers");
    this.rain = apply3(apply4(rainCount), effectMaterial(rainVertex, rainFragment, {
      uRain: this.rainK,
      uCount: {
        value: rainCount
      },
      uRainColor: this.rainColor
    }, DoubleSide), 26, "rain");
  }
  ignite(x, y, z, w = 0) {
    this.wave.value.set(x, y, effectClock.uT.value + w, 13);
    this.waveColor.value.copy(z);
  }
  shatter(x, y, z) {
    this.brk.value.set(x, y, effectClock.uT.value, 1.1);
    this.breakColor.value.copy(z);
  }
  update(value4, value5, value6, value7, value8, value9, value10 = 1) {
    this.rise.value = value10;
    const value11 = effectClock.uT.value;
    const value12 = value11 - this.wave.value.z;
    const value13 = value11 - this.brk.value.z;
    this.curtain.visible = value12 >= 0 && value12 < 1.4;
    this.floor.visible = value12 >= 0 && value12 < 2.6 || value13 >= 0 && value13 < this.brk.value.w;
    this.amount.value = value4;
    this.embers.visible = value4 > .01;
    this.emberColor.value.copy(value5);
    this.heart.value.x = value6;
    this.heart.value.y = value7;
    this.rainK.value = value8;
    this.rain.visible = value8 > .01;
    this.rainColor.value.copy(value9);
  }
  clear() {
    this.wave.value.z = -99;
    this.brk.value.z = -99;
  }
  dispose() {
    for (const item29 of this.owned) {
      item29.dispose();
    }
  }
};

export { PowerField }
