// Boards, hoops, supports, net and response. See issues 044.

import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, DataTexture, DoubleSide, Euler, FloatType, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, MathUtils, Matrix4, Mesh, NoColorSpace, NormalBlending, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import { appendChunk, latticeNoiseGLSL, makeCanvasTexture, modifyShader, prependChunk } from '../../render/geometry.js'
import { sharedSceneUniforms } from '../../render/graphics.js'
import { SeededRandom, newColor, scaleColor } from '../../presentation/focus.js'
import { CourtGeometryBuilder, glowModes, smoothPath } from './primitives.js'
import { ballRadius, courtDimensions } from '../../catalog/rules.js'
import { createStageMaterial } from '../../presentation/studio-materials.js'
import { dunks } from '../../catalog/moves.js'
import particlePresets from '../../data/courts/shared/hoops/particlePresets.json' with {type:'json'}
import burstPresets from '../../data/courts/shared/hoops/burstPresets.json' with {type:'json'}

class EffectInstances {
  constructor(stride, make) {
    this.stride = stride;
    this.make = make;
  }
  data = [];
  mesh = null;
  push(...value4) {
    this.data.push(...value4);
  }
  build(attributes) {
    const ratio = this.data.length / this.stride;
    if (!ratio) {
      return null;
    }
    const instancedBufferGeometry = new InstancedBufferGeometry();
    instancedBufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    instancedBufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
    const instancedInterleavedBuffer = new InstancedInterleavedBuffer(new Float32Array(this.data), this.stride);
    let result = 0;
    for (const [attribute, attribute2] of attributes) {
      instancedBufferGeometry.setAttribute(attribute, new InterleavedBufferAttribute(instancedInterleavedBuffer, attribute2, result));
      result += attribute2;
    }
    instancedBufferGeometry.instanceCount = ratio;
    const mesh = this.make(instancedBufferGeometry);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    this.mesh = mesh;
    return mesh;
  }
}
const hoopsEffectUniformsGLSL = `
  uniform float uTime, uBeat, uHype, uLightsOut; uniform vec3 uLightsColor;
  ${latticeNoiseGLSL}
  float kFx( float m, float p ) {
    if ( m < 0.5 ) return 1.0;
    if ( m < 1.5 ) { float t = uTime + p * 37.0, bad = step( 0.82, kHash( floor( t * 0.45 ) + p * 91.0 ) ); return mix( 0.97 + 0.03 * sin( t * 47.0 ), step( 0.4, kHash( floor( t * 17.0 ) + p * 13.0 ) ) * 0.85 + 0.12, bad ); }
    if ( m < 2.5 ) return 0.16 + 0.84 * smoothstep( 0.42, 0.62, 1.0 - abs( fract( p - uTime * 0.8 ) - 0.5 ) * 2.0 );
    if ( m < 3.5 ) return 0.5 + 0.5 * exp( -fract( uBeat * 4.0 + p ) * 3.5 ) * ( 0.6 + 0.6 * uHype );
    if ( m < 4.5 ) return 0.05 + 0.95 * smoothstep( 0.55, 0.75, sin( uTime * 2.2 + p * 6.28 ) );
    return 0.35 + 0.65 * kNoise( vec2( uTime * 1.6 + p * 53.0, p * 17.0 ) );
  }
  float kDark( float x, float survives ) { return mix( 1.0, survives, clamp( uLightsOut * 1.7 - 0.7 * smoothstep( -26.0, 26.0, x ), 0.0, 1.0 ) ); }`;
const effectUniforms = () => ({
  uTime: sharedSceneUniforms.uTime,
  uBeat: sharedSceneUniforms.uBeat,
  uHype: sharedSceneUniforms.uHype,
  uLightsOut: sharedSceneUniforms.uLightsOut,
  uLightsColor: sharedSceneUniforms.uLightsColor
});
const haloVertexGLSL = `
  attribute vec4 aAt, aCol, aFx; varying vec2 vQ; varying vec4 vC; ${hoopsEffectUniformsGLSL}
  void main() {
    vec4 w = modelMatrix * vec4( aAt.xyz, 1.0 ), v = viewMatrix * w; float d = length( v.xyz ), k = kFx( aFx.x, aFx.y ) * kDark( w.x, aFx.z );
    // Shrink away right in front of the lens; pull toward the eye so lamp housings do not cut the glow.
    v.xyz *= 1.0 - min( 0.35, aAt.w * 0.6 ) / d; v.xy += position.xy * aAt.w; k *= smoothstep( 0.6, 2.5, d );
    vC = vec4( mix( aCol.rgb, uLightsColor * max( aCol.r, max( aCol.g, aCol.b ) ), aFx.w * uLightsOut ) * k, aCol.a ); vQ = position.xy; gl_Position = projectionMatrix * v;
  }`;
const haloFragmentGLSL = `
  varying vec2 vQ; varying vec4 vC;
  void main() { float d = length( vQ ); if ( d >= 1.0 ) discard; float g = 1.0 - d; gl_FragColor = vec4( vC.rgb * ( pow( g, 2.6 ) * 0.5 + pow( g, 9.0 ) * 1.4 * vC.a ), 1.0 ); }`;
function addHalo(court, at, size, color, intensity = .7, options = {}) {
  const color2 = newColor(color).multiplyScalar(intensity);
  const value = court.b.local(at);
  getEffectPool(court, "halo", 12, [["aAt", 4], ["aCol", 4], ["aFx", 4]], value2 => {
    const mesh = new Mesh(value2, new ShaderMaterial({
      name: "halos",
      vertexShader: haloVertexGLSL,
      fragmentShader: haloFragmentGLSL,
      uniforms: effectUniforms(),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending
    }));
    mesh.renderOrder = 12;
    return mesh;
  }).push(value[0], value[1], value[2], size, color2.r, color2.g, color2.b, options.core ?? 1, glowModes[options.fx ?? "steady"], options.phase ?? court.rng.next(), options.survives ?? .03, options.team ?? 0);
}
const coneVertexGLSL = `
  attribute vec4 aA, aB, aCol, aFx; varying vec3 vQ; varying vec4 vC; varying vec3 vW; ${hoopsEffectUniformsGLSL}
  void main() {
    // A quad through the axis that turns toward the eye: soft on both sides from everywhere.
    vec3 A = ( modelMatrix * vec4( aA.xyz, 1.0 ) ).xyz, B = ( modelMatrix * vec4( aB.xyz, 1.0 ) ).xyz, ax = B - A; float t = position.y * 0.5 + 0.5; vec3 p = mix( A, B, t ), side = normalize( cross( ax, cameraPosition - p ) );
    float r = mix( aA.w, aB.w, t ), facing = abs( dot( normalize( ax ), normalize( cameraPosition - p ) ) );
    p += side * position.x * r; vW = p;
    // Offset and radius are both linear across the trapezoid; their ratio is exact, a plain UV would shear.
    float d = distance( cameraPosition, p ); vQ = vec3( position.x * r, t, r );
    vC = vec4( mix( aCol.rgb, uLightsColor * max( aCol.r, max( aCol.g, aCol.b ) ), aFx.w * uLightsOut ) * kFx( aFx.x, aFx.y ) * kDark( A.x, aFx.z ) * smoothstep( 0.98, 0.75, facing ) * smoothstep( 0.8, 4.0, d ), aCol.a );
    gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
  }`;
const coneFragmentGLSL = `
  varying vec3 vQ; varying vec4 vC; varying vec3 vW; uniform float uTime; ${latticeNoiseGLSL}
  void main() {
    float s = 1.0 - min( 1.0, abs( vQ.x ) / max( vQ.z, 1e-4 ) ), e = s * s * ( 3.0 - 2.0 * s ), along = pow( clamp( 1.0 - vQ.y, 0.0, 1.0 ), vC.a ) * smoothstep( 0.0, 0.03, vQ.y );
    float n = kNoise( vec2( vW.x * 0.7 + vW.z * 0.5 + uTime * 0.13, vW.y * 0.6 - uTime * 0.09 ) );
    gl_FragColor = vec4( vC.rgb * e * along * ( 0.62 + 0.76 * n ), 1.0 );
  }`;
function addLightCone(court, options) {
  const color = newColor(options.color).multiplyScalar(options.intensity ?? .35);
  const value = court.b.local(options.at);
  const value2 = court.b.local(options.to);
  getEffectPool(court, "cone", 16, [["aA", 4], ["aB", 4], ["aCol", 4], ["aFx", 4]], value3 => {
    const mesh = new Mesh(value3, new ShaderMaterial({
      name: "cones",
      vertexShader: coneVertexGLSL,
      fragmentShader: coneFragmentGLSL,
      uniforms: effectUniforms(),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide
    }));
    mesh.renderOrder = 11;
    return mesh;
  }).push(value[0], value[1], value[2], options.r0 ?? .12, value2[0], value2[1], value2[2], options.r, color.r, color.g, color.b, options.falloff ?? 1.4, glowModes[options.fx ?? "steady"], options.phase ?? court.rng.next(), options.survives ?? .03, options.team ?? 0);
}
const hazeVertexGLSL = `
  attribute vec4 aAt, aCol, aSz; varying vec2 vQ; varying vec4 vC; varying vec3 vW; ${hoopsEffectUniformsGLSL}
  void main() {
    // Upright card that turns around its vertical axis only.
    vec3 A = ( modelMatrix * vec4( aAt.xyz, 1.0 ) ).xyz; vec2 d = normalize( cameraPosition.xz - A.xz ); vec3 side = vec3( d.y, 0.0, -d.x );
    vec3 p = A + side * position.x * aSz.x + vec3( 0.0, position.y * aSz.y, 0.0 );
    vW = p; vQ = position.xy; float far = distance( cameraPosition.xz, A.xz );
    vC = vec4( mix( aCol.rgb * kDark( A.x, 0.05 ), uLightsColor * 0.10, uLightsOut * aSz.w ), aCol.a * smoothstep( 2.0, 7.0, far ) ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
  }`;
const hazeFragmentGLSL = `
  varying vec2 vQ; varying vec4 vC; varying vec3 vW; uniform float uTime; ${latticeNoiseGLSL}
  void main() {
    vec2 e = 1.0 - vQ * vQ; float m = max( e.x, 0.0 ) * max( e.y, 0.0 ); m *= m;
    float n = kFbm( vec2( vW.x * 0.35 + vW.z * 0.31 + uTime * 0.05, vW.y * 0.5 - uTime * 0.03 ), vec2( 1e5 ), 3 );
    gl_FragColor = vec4( vC.rgb, vC.a * m * smoothstep( 0.15, 0.75, n ) );
  }`;
function addHaze(court, options) {
  const color = newColor(options.color);
  const value = court.b.local(options.at);
  getEffectPool(court, "haze", 12, [["aAt", 4], ["aCol", 4], ["aSz", 4]], value2 => {
    const mesh = new Mesh(value2, new ShaderMaterial({
      name: "haze",
      vertexShader: hazeVertexGLSL,
      fragmentShader: hazeFragmentGLSL,
      uniforms: effectUniforms(),
      transparent: true,
      depthWrite: false,
      side: DoubleSide
    }));
    mesh.renderOrder = 10;
    mesh.userData.noReflect = true;
    return mesh;
  }).push(value[0], value[1], value[2], 0, color.r, color.g, color.b, options.alpha ?? .25, options.size[0] / 2, options.size[1] / 2, 0, options.team ?? .6);
}
const causticVertexGLSL = `
  attribute vec3 aAt, aX, aY, aCol; attribute vec4 aP; varying vec4 vQ, vC; ${hoopsEffectUniformsGLSL}
  void main() {
    vec4 w = modelMatrix * vec4( aAt + aX * position.x + aY * position.y, 1.0 );
    vQ = vec4( position.xy, position.xy * vec2( length( aX ), length( aY ) ) / aP.x + aP.z * 31.0 );
    vC = vec4( mix( aCol * kDark( w.x, 0.06 ), uLightsColor * max( aCol.r, max( aCol.g, aCol.b ) ), uLightsOut * aP.w ), aP.y ); gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const causticFragmentGLSL = `
  varying vec4 vQ, vC; uniform float uTime; ${latticeNoiseGLSL}
  void main() {
    // Borders between cells whose shape swims: thin threads that thicken where they meet.
    float t = uTime * vC.a; vec2 p = vQ.zw; p += vec2( kNoise( p * 0.9 + t * 0.5 ), kNoise( p * 0.9 + 7.0 - t * 0.43 ) ) * 1.1 + vec2( kNoise( p * 2.3 - t * 0.7 ), kNoise( p * 2.3 + 5.0 + t * 0.6 ) ) * 0.28;
    float d = kVoroEdge( p, vec2( 1e5 ), 0.95 ), l = exp( -d * 13.0 ) + 0.22 * exp( -d * 3.6 ), e = ( 1.0 - vQ.x * vQ.x ) * ( 1.0 - vQ.y * vQ.y );
    l *= 0.45 + 1.1 * kNoise( vQ.zw * 0.55 + vec2( t * 0.12, -t * 0.2 ) );
    gl_FragColor = vec4( vC.rgb * l * smoothstep( 0.0, 0.7, e ), 1.0 );
  }`;
function addCaustics(court, options) {
  const color = newColor(options.color).multiplyScalar(options.intensity ?? .5);
  const cosine = Math.cos(options.ry ?? 0);
  const sine = Math.sin(options.ry ?? 0);
  const [items, items2] = [options.size[0] / 2, options.size[1] / 2];
  const value = court.b.local(options.at);
  const apply = (x, y, z) => court.b.local([options.at[0] + x, options.at[1] + y, options.at[2] + z]).map((item, index) => item - value[index]);
  const value2 = apply(cosine * items, 0, -sine * items);
  const value3 = options.flat ? apply(-sine * items2, 0, -cosine * items2) : apply(0, items2, 0);
  getEffectPool(court, "caustic", 16, [["aAt", 3], ["aX", 3], ["aY", 3], ["aCol", 3], ["aP", 4]], value4 => {
    const mesh = new Mesh(value4, new ShaderMaterial({
      name: "caustics",
      vertexShader: causticVertexGLSL,
      fragmentShader: causticFragmentGLSL,
      uniforms: effectUniforms(),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2
    }));
    mesh.renderOrder = 4;
    mesh.userData.noReflect = true;
    return mesh;
  }).push(value[0], value[1], value[2], value2[0], value2[1], value2[2], value3[0], value3[1], value3[2], color.r, color.g, color.b, options.scale ?? .45, options.speed ?? 1, court.rng.next(), options.team ?? .5);
}
const puffVertexGLSL = `
  attribute vec4 aAt, aVel, aCol, aSz; varying vec2 vQ; varying vec4 vC; varying vec3 vN; ${hoopsEffectUniformsGLSL}
  void main() {
    float life = aSz.z, t = fract( uTime / life + aAt.w ), age = t * life, seed = aAt.w * 91.7 + floor( uTime / life + aAt.w ) * 3.13;
    vec2 j = kHash2( vec2( seed, aSz.w ) ) - 0.5;
    float drag = ( 1.0 - exp( -age * 0.55 ) ) / 0.55;
    vec3 p = ( modelMatrix * vec4( aAt.xyz, 1.0 ) ).xyz + vec3( j.x, 0.0, j.y ) * aSz.x * 1.6 + aVel.xyz * drag;
    p.x += ( kNoise( vec2( age * 0.7 + seed, 1.7 ) ) - 0.5 ) * age * 0.55; p.z += ( kNoise( vec2( age * 0.7 + seed, 7.7 ) ) - 0.5 ) * age * 0.45;
    float size = mix( aSz.x, aSz.y, pow( t, 0.7 ) ), fade = smoothstep( 0.0, 0.14, t ) * pow( 1.0 - t, 1.4 );
    vec4 v = viewMatrix * vec4( p, 1.0 ); float a = seed * 6.28 + age * ( j.x * 1.4 ), cs = cos( a ), sn = sin( a ); v.xy += mat2( cs, sn, -sn, cs ) * position.xy * size;
    vQ = position.xy; vN = vec3( seed, t, aVel.w );
    // aVel.w: 0 lit vapour, 1 flame.
    float dark = kDark( p.x, aVel.w > 0.5 ? 0.5 : 0.10 );
    vC = vec4( mix( aCol.rgb * dark, uLightsColor * 0.16, uLightsOut * ( 1.0 - aVel.w ) * 0.8 ), aCol.a * fade * smoothstep( 0.8, 3.0, -v.z ) ); gl_Position = projectionMatrix * v;
  }`;
const puffFragmentGLSL = `
  varying vec2 vQ; varying vec4 vC; varying vec3 vN; ${latticeNoiseGLSL}
  void main() {
    float d = length( vQ ); if ( d > 1.0 ) discard;
    float n = kFbm( vQ * 1.4 + vN.x * 7.0, vec2( 1e5 ), 3 ), m = smoothstep( 1.0, 0.15, d + ( n - 0.5 ) * 1.1 );
    if ( vN.z > 0.5 ) {
      // Flame: hot heart, red edge, no smoke of its own.
      float k = m * ( 1.0 - vN.y ); vec3 f = mix( vec3( 1.6, 0.25, 0.03 ), vec3( 3.4, 2.0, 0.7 ), smoothstep( 0.35, 0.95, k ) ) * vC.rgb; gl_FragColor = vec4( f * k * vC.a, 0.0 );
    } else { float a = m * vC.a; gl_FragColor = vec4( vC.rgb * ( 0.72 + 0.5 * n ) * ( 0.85 + 0.25 * vQ.y ) * a, a ); }
  }`;
function skyParticleColor(court, strength) {
  const {
    key,
    hemi
  } = court.look;
  const color = newColor(hemi.sky).multiplyScalar(hemi.intensity * .3).add(newColor(key.color).multiplyScalar(key.intensity * .13));
  return color.multiplyScalar(strength / Math.max(1, color.r, color.g, color.b));
}
function addPuffs(court, options, defaults, mode) {
  const collection = {
    ...defaults,
    ...options
  };
  const color = newColor(collection.color);
  const maxValue = Math.max(4, Math.round(collection.count * (.5 + .5 * court.quality.density)));
  const value = court.b.local(collection.at);
  const items = getEffectPool(court, "puff", 16, [["aAt", 4], ["aVel", 4], ["aCol", 4], ["aSz", 4]], value3 => {
    const mesh = new Mesh(value3, new ShaderMaterial({
      name: "puffs",
      vertexShader: puffVertexGLSL,
      fragmentShader: puffFragmentGLSL,
      uniforms: effectUniforms(),
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor
    }));
    mesh.renderOrder = 13;
    return mesh;
  });
  const value2 = court.rng.next();
  for (let index = 0; index < maxValue; index++) {
    items.push(value[0], value[1], value[2], (index + value2) / maxValue, collection.velocity[0], collection.velocity[1], collection.velocity[2], mode, color.r, color.g, color.b, collection.alpha, collection.size[0], collection.size[1], collection.life * (.85 + .3 * court.rng.next()), court.rng.next() * 99);
  }
}
const addSteam = (court, options) => addPuffs(court, options, {
  color: skyParticleColor(court, .8),
  count: 16,
  velocity: [.12, .85, .05],
  size: [.22, 1.25],
  life: 4.2,
  alpha: .2
}, 0);
const addSmoke = (court, options) => addPuffs(court, options, {
  color: skyParticleColor(court, .16),
  count: 14,
  velocity: [.25, 1, 0],
  size: [.15, 1.1],
  life: 5,
  alpha: .28
}, 0);
const addSparks = (court, options) => addPuffs(court, options, {
  color: "#ffffff",
  count: 22,
  velocity: [0, 1.5, 0],
  size: [.24, .07],
  life: .75,
  alpha: .9
}, 1);
function addParticles(court, options) {
  const collection = {
    ...particlePresets[options.kind],
    ...options
  };
  const rounded = Math.round(collection.count * (.35 + .65 * court.quality.density));
  const mODE = particlePresets[options.kind].mode;
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  instancedBufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const float32Array = new Float32Array(rounded * 4);
  for (let index = 0; index < float32Array.length; index++) {
    float32Array[index] = court.rng.next();
  }
  instancedBufferGeometry.setAttribute("aP", new InstancedBufferAttribute(float32Array, 4));
  instancedBufferGeometry.instanceCount = rounded;
  const value = collection.box ?? [34, 13, 30];
  const value2 = mODE === 0 || mODE >= 4;
  const shaderMaterial = new ShaderMaterial({
    name: `particles:${options.kind}`,
    transparent: true,
    depthWrite: false,
    blending: value2 ? AdditiveBlending : NormalBlending,
    side: DoubleSide,
    defines: {
      MODE: mODE
    },
    uniforms: {
      ...effectUniforms(),
      uBox: {
        value: new Vector3(...value)
      },
      uVel: {
        value: new Vector3(...collection.velocity)
      },
      uSize: {
        value: collection.size
      },
      uC1: {
        value: newColor(collection.color)
      },
      uC2: {
        value: newColor(collection.color2)
      },
      uIn: {
        value: new Vector2(...(collection.within ?? [999, 999]))
      },
      uSky: sharedSceneUniforms.uEnvRim
    },
    vertexShader: `
      attribute vec4 aP; varying vec2 vQ; varying vec4 vC; uniform vec3 uBox, uVel, uC1, uC2; uniform vec2 uIn; uniform float uSize; ${hoopsEffectUniformsGLSL}
      void main() {
        vec3 f = vec3( -viewMatrix[ 0 ][ 2 ], 0.0, -viewMatrix[ 2 ][ 2 ] ), mid = vec3( cameraPosition.x, uBox.y * 0.5, cameraPosition.z ) + normalize( f + 1e-4 ) * uBox.z * 0.42;
        vec3 p = aP.xyz * uBox + uVel * uTime * ( 0.75 + 0.5 * aP.w );
        #if MODE == 2 || MODE == 3
          p.x += sin( uTime * ( 0.6 + aP.w ) + aP.y * 40.0 ) * 0.35; p.z += cos( uTime * ( 0.5 + aP.x ) + aP.w * 40.0 ) * 0.3;
        #elif MODE == 0 || MODE == 4
          p += ( vec3( kNoise( vec2( uTime * 0.21, aP.x * 91.0 ) ), kNoise( vec2( uTime * 0.17, aP.y * 91.0 ) ), kNoise( vec2( uTime * 0.19, aP.z * 91.0 ) ) ) - 0.5 ) * 2.4;
        #elif MODE == 5
          p += vec3( sin( uTime * ( 0.7 + aP.w ) + aP.x * 50.0 ), 0.6 * sin( uTime * ( 1.1 + aP.x ) + aP.z * 50.0 ), cos( uTime * ( 0.6 + aP.y ) + aP.y * 50.0 ) ) * 0.8;
        #endif
        // Wrap around the box that travels with the view.
        p = mid + ( fract( ( p - mid ) / uBox + 0.5 ) - 0.5 ) * uBox;
        float k = step( abs( p.x ), uIn.x ) * step( abs( p.z ), uIn.y ) * step( 0.0, p.y ); vec4 v = viewMatrix * vec4( p, 1.0 ); float dist = -v.z;
        float s = uSize * ( 0.6 + 0.8 * aP.w ); vec2 q = position.xy;
        #if MODE == 1
          vec3 dir = normalize( ( viewMatrix * vec4( uVel, 0.0 ) ).xyz ); vec2 ax = normalize( dir.xy + 1e-5 ); v.xyz += dir * q.y * 0.26; v.xy += vec2( -ax.y, ax.x ) * q.x * max( s, dist * 0.00055 );
        #elif MODE == 3
          float a = uTime * ( 1.5 + aP.x * 2.0 ) + aP.w * 40.0; vec3 e1 = vec3( cos( a ), sin( a ) * 0.5, sin( a ) * 0.8 ), e2 = vec3( -sin( a * 0.7 ), cos( a * 0.7 ), 0.4 ); v.xyz += ( e1 * q.x + e2 * q.y * 0.6 ) * s;
        #else
          v.xy += q * max( s, dist * 0.0007 );
        #endif
        k *= smoothstep( 0.5, 2.2, dist ) * smoothstep( uBox.z * 0.95, uBox.z * 0.55, dist );
        vec3 col = mix( uC1, uC2, aP.y ); vQ = q; float al = 1.0;
        #if MODE == 0
          al = 0.42 * ( 0.5 + 0.5 * sin( uTime * 1.3 + aP.w * 60.0 ) ); col *= mix( 1.0, 0.25, uLightsOut );
        #elif MODE == 1
          al = 0.26; col *= mix( 1.0, 0.22, uLightsOut );
        #elif MODE == 2
          al = 0.9; col *= mix( 1.0, 0.14, uLightsOut ); col = mix( col, uLightsColor * 0.35, uLightsOut * 0.5 );
        #elif MODE == 3
          al = 1.0; col *= mix( 1.0, 0.10, uLightsOut );
        #elif MODE == 4
          al = ( 0.55 + 0.45 * sin( uTime * 9.0 + aP.w * 80.0 ) ) * 2.2;
        #else
          al = smoothstep( 0.35, 0.8, sin( uTime * ( 1.0 + aP.w ) + aP.x * 70.0 ) ) * 2.4;
        #endif
        vC = vec4( col, al * k ); gl_Position = projectionMatrix * v; if ( k <= 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
      }`,
    fragmentShader: `
      varying vec2 vQ; varying vec4 vC;
      void main() {
        float d = length( vQ );
        #if MODE == 1
          float m = ( 1.0 - abs( vQ.x ) ) * ( 1.0 - vQ.y * vQ.y );
        #elif MODE == 3
          float m = smoothstep( 1.0, 0.85, length( vec2( vQ.x, vQ.y * ( 1.0 + 0.5 * vQ.x ) ) ) );
        #elif MODE == 2
          float m = smoothstep( 1.0, 0.3, d );
        #else
          float m = pow( max( 0.0, 1.0 - d ), 1.6 ) * 1.6;
        #endif
        if ( m <= 0.0 ) discard; gl_FragColor = vec4( vC.rgb${value2 ? " * vC.a * m, 1.0" : ", vC.a * m"} );
      }`
  });
  const mesh = new Mesh(instancedBufferGeometry, shaderMaterial);
  mesh.name = `particles:${options.kind}`;
  mesh.frustumCulled = false;
  mesh.renderOrder = 14;
  court.add(mesh, {
    reflect: false
  });
  return mesh;
}
function addBurst(court, options) {
  const collection = {
    ...burstPresets[options.kind],
    ...options
  };
  const maxValue = Math.max(8, Math.round(collection.count * (.35 + .65 * court.quality.density)));
  const instancedBufferGeometry = new InstancedBufferGeometry();
  instancedBufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  instancedBufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const float32Array = new Float32Array(maxValue * 4);
  const float32Array2 = new Float32Array(maxValue * 4);
  const float32Array3 = new Float32Array(maxValue * 3);
  for (let index = 0; index < maxValue; index++) {
    const value = collection.from[index % collection.from.length];
    float32Array.set([value[0] + court.rng.range(-1, 1) * value[3], value[1], value[2] + court.rng.range(-1, 1) * value[4], court.rng.next()], index * 4);
    float32Array2.set([collection.velocity[0] + court.rng.gauss() * collection.spread, collection.velocity[1] * court.rng.range(.6, 1.2) + court.rng.gauss() * collection.spread * .4, collection.velocity[2] + court.rng.gauss() * collection.spread, court.rng.next()], index * 4);
    newColor(court.rng.pick(collection.colors)).toArray(float32Array3, index * 3);
  }
  instancedBufferGeometry.setAttribute("aAt", new InstancedBufferAttribute(float32Array, 4));
  instancedBufferGeometry.setAttribute("aVel", new InstancedBufferAttribute(float32Array2, 4));
  instancedBufferGeometry.setAttribute("aCol", new InstancedBufferAttribute(float32Array3, 3));
  const uStart = {
    value: -1e3
  };
  const matches = collection.mode === 1;
  const mesh = new Mesh(instancedBufferGeometry, new ShaderMaterial({
    name: `burst:${options.kind}`,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: matches ? AdditiveBlending : NormalBlending,
    defines: {
      MODE: collection.mode
    },
    uniforms: {
      ...effectUniforms(),
      uStart,
      uB: {
        value: new Vector4(collection.size, collection.life, collection.g, collection.drag)
      }
    },
    vertexShader: `
      attribute vec4 aAt, aVel; attribute vec3 aCol; varying vec2 vQ; varying vec4 vC; uniform float uStart; uniform vec4 uB; ${hoopsEffectUniformsGLSL}
      void main() {
        float life = uB.y * ( 0.65 + 0.35 * aVel.w ), t = uTime - uStart - aAt.w * ${collection.mode === 0 ? "0.9" : "0.12"}, a = clamp( t / life, 0.0, 1.0 ), k = uB.w, e = ( 1.0 - exp( -k * t ) ) / k;
        // Closed form of a throw with air drag.
        vec3 p = aAt.xyz + aVel.xyz * e; p.y += uB.z / k * ( t - e ); vec2 q = position.xy; float s = uB.x * ( 0.6 + 0.8 * aVel.w ), al = 1.0;
        #if MODE == 0
          p.xz += ( vec2( kNoise( vec2( t * 0.6, aAt.w * 90.0 ) ), kNoise( vec2( t * 0.6, aVel.w * 90.0 ) ) ) - 0.5 ) * t * 0.5; s *= 0.35 + 1.5 * a; al = 0.20 * smoothstep( 0.0, 0.1, a ) * pow( 1.0 - a, 1.5 );
        #elif MODE == 2
          p.xz += vec2( sin( t * 2.3 + aAt.w * 50.0 ), cos( t * 1.9 + aVel.w * 50.0 ) ) * 0.22 * min( t, 1.0 ); al = 1.0 - smoothstep( 0.85, 1.0, a );
        #else
          al = 1.0 - a * a;
        #endif
        float floor0 = step( 0.015, p.y ); p.y = max( p.y, 0.015 ); vec4 v = viewMatrix * vec4( p, 1.0 );
        #if MODE == 1
          vec3 w = aVel.xyz * exp( -k * t ) + vec3( 0.0, uB.z / k * ( 1.0 - exp( -k * t ) ), 0.0 ); vec3 dir = ( viewMatrix * vec4( w, 0.0 ) ).xyz; vec2 ax = normalize( dir.xy + 1e-5 );
          v.xyz += dir * q.y * 0.018 * floor0; v.xy += vec2( -ax.y, ax.x ) * q.x * max( s, -v.z * 0.0006 ) + ax * q.y * s;
        #elif MODE == 2
          // A scrap right in front of the lens would hide a face: there it shrinks to nothing.
          s *= smoothstep( 1.4, 5.0, -v.z );
          float r = ( t * ( 5.0 + aVel.w * 6.0 ) ) * floor0 + aAt.w * 40.0; vec3 e1 = vec3( cos( r ), sin( r ) * 0.4, sin( r ) * 0.8 ), e2 = vec3( -sin( r * 0.7 ) * 0.5, cos( r * 0.7 ), 0.5 ); v.xyz += ( e1 * q.x + e2 * q.y * 1.5 ) * s;
        #else
          v.xy += q * s;
        #endif
        float lit = ${matches ? "mix( 2.6, 3.4, uLightsOut )" : "0.85 * mix( 1.0, 0.14, uLightsOut )"};
        vC = vec4( ${options.kind === "sparks" ? "aCol" : "mix( aCol, uLightsColor, uLightsOut * 0.7 )"} * lit, al ); vQ = q; gl_Position = projectionMatrix * v; if ( t <= 0.0 || a >= 1.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
      }`,
    fragmentShader: `
      varying vec2 vQ; varying vec4 vC;
      void main() {
        #if MODE == 2
          float m = 1.0;
        #elif MODE == 1
          float m = max( 0.0, 1.0 - abs( vQ.x ) ) * ( 1.0 - vQ.y * vQ.y );
        #else
          float d = length( vQ ), m = max( 0.0, 1.0 - d ); m *= m;
        #endif
        gl_FragColor = vec4( vC.rgb${matches ? " * vC.a * m, 1.0" : ", vC.a * m"} );
      }`
  }));
  mesh.name = `burst:${options.kind}`;
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 15;
  court.add(mesh, {
    reflect: false
  });
  court.onFrame(() => {
    if (mesh.visible && sharedSceneUniforms.uTime.value - uStart.value > collection.life + 1) {
      mesh.visible = false;
    }
  });
  return {
    mesh,
    fire: (value2 = 1) => {
      uStart.value = sharedSceneUniforms.uTime.value;
      instancedBufferGeometry.instanceCount = Math.max(1, Math.round(maxValue * Math.min(1, value2)));
      mesh.visible = true;
    }
  };
}
const effectPools = new WeakMap();
function getEffectPool(court, key, stride, attributes, factory) {
  let lookup = effectPools.get(court);
  if (!lookup) {
    lookup = new Map();
    effectPools.set(court, lookup);
  }
  let lookup2 = lookup.get(court.b);
  if (!lookup2) {
    lookup2 = new Map();
    lookup.set(court.b, lookup2);
  }
  let result = lookup2.get(key);
  if (!result) {
    result = {
      pool: new EffectInstances(stride, factory),
      names: attributes
    };
    lookup2.set(key, result);
  }
  return result.pool;
}
function finishEffects(court) {
  for (const [item, item2] of effectPools.get(court) ?? []) {
    for (const {
      pool,
      names
    } of item2.values()) {
      const value = pool.build(names);
      if (value) {
        if (item === court.b) {
          court.add(value, {
            reflect: !value.userData.noReflect
          });
        } else {
          court.groupOf(item).add(value);
        }
      }
    }
  }
}
const netColumns = 12;
const netRows = 8;
const netPoints = netColumns * netRows;
// Use a fixed 1/120 second interval for knot integration, kick velocities, lift timing and interpolated ball contacts.
const netTickSeconds = 1 / 120;
const netRadii = [.232, .222, .205, .187, .172, .163, .158, .16];
const netDepths = [.028, .085, .145, .205, .265, .325, .385, .45];
const netLinks = [];
for (let index2 = 0; index2 < netRows - 1; index2++) {
  for (let index3 = 0; index3 < netColumns; index3++) {
    const value2 = index2 % 2 ? (index3 + 1) % netColumns : (index3 + netColumns - 1) % netColumns;
    netLinks.push([index2 * netColumns + index3, (index2 + 1) * netColumns + index3], [index2 * netColumns + index3, (index2 + 1) * netColumns + value2]);
  }
}
const netRestLengths = new Float32Array(netLinks.length);
const netStartOffsets = Uint16Array.from(netLinks, ([value]) => value * 3);
const netEndOffsets = Uint16Array.from(netLinks, ([, value]) => value * 3);
// Store rim-relative XYZ offsets in metres for eight staggered rows of twelve knots so both baskets share the same rest lengths.
const netRestPositions = new Float32Array(netPoints * 3);
for (let index4 = 0; index4 < netRows; index4++) {
  for (let index5 = 0; index5 < netColumns; index5++) {
    const value3 = (index5 + (index4 % 2 ? .5 : 0)) / netColumns * Math.PI * 2;
    netRestPositions.set([Math.cos(value3) * netRadii[index4], -netDepths[index4], Math.sin(value3) * netRadii[index4]], (index4 * netColumns + index5) * 3);
  }
}
netLinks.forEach(([item, item2], index) => {
  netRestLengths[index] = Math.hypot(netRestPositions[item * 3] - netRestPositions[item2 * 3], netRestPositions[item * 3 + 1] - netRestPositions[item2 * 3 + 1], netRestPositions[item * 3 + 2] - netRestPositions[item2 * 3 + 2]);
});
// Pin the top row to the tilted rim, delay swish lift by 90 ms and run four passes of cord constraints and nearby ball separation after each Verlet step.
class NetCloth {
  constructor(centerX) {
    this.cx = centerX;
    for (let index6 = 0; index6 < netPoints; index6++) {
      this.p[index6 * 3] = this.q[index6 * 3] = centerX + netRestPositions[index6 * 3];
      this.p[index6 * 3 + 1] = this.q[index6 * 3 + 1] = courtDimensions.rimY + netRestPositions[index6 * 3 + 1];
      this.p[index6 * 3 + 2] = this.q[index6 * 3 + 2] = netRestPositions[index6 * 3 + 2];
    }
  }
  p = new Float32Array(netPoints * 3);
  q = new Float32Array(netPoints * 3);
  tilt = 0;
  lift = 0;
  liftIn = 0;
  awake = 1;
  swish(speed) {
    this.lift = Math.min(1, .35 + speed * .07);
    this.liftIn = .09;
    this.awake = 2.5;
  }
  kick(velocityX, velocityY, velocityZ) {
    for (let index6 = netColumns; index6 < netPoints; index6++) {
      const value4 = Math.floor(index6 / netColumns) / netRows * netTickSeconds;
      this.q[index6 * 3] -= velocityX * value4;
      this.q[index6 * 3 + 1] -= velocityY * value4;
      this.q[index6 * 3 + 2] -= velocityZ * value4;
    }
    this.awake = 2;
  }
  step(ballX, ballY, ballZ, velocityY, time) {
    const {
      p: positions,
      q: previousPositions
    } = this;
    const cosTilt = Math.cos(this.tilt);
    const sinTilt = Math.sin(this.tilt);
    const signedBoardOffsetX = Math.sign(this.cx) * (courtDimensions.boardX - courtDimensions.hoopX);
    let activeLift = 0;
    if (this.lift > 0) {
      this.liftIn -= netTickSeconds;
      if (this.liftIn < 0) {
        activeLift = this.lift;
        this.lift = this.liftIn < -.05 ? 0 : this.lift;
      }
    }
    const wind = Math.sin(time * 1.3 + this.cx) * .35 + Math.sin(time * 2.9) * .2;
    for (let index6 = 0; index6 < netPoints; index6++) {
      const value4 = index6 * 3;
      const value5 = netRestPositions[value4] - signedBoardOffsetX;
      const netRestPosition = netRestPositions[value4 + 1];
      const value6 = this.cx + signedBoardOffsetX + value5 * cosTilt - netRestPosition * sinTilt;
      const value7 = courtDimensions.rimY + value5 * sinTilt + netRestPosition * cosTilt;
      const netRestPosition2 = netRestPositions[value4 + 2];
      if (index6 < netColumns) {
        positions[value4] = previousPositions[value4] = value6;
        positions[value4 + 1] = previousPositions[value4 + 1] = value7;
        positions[value4 + 2] = previousPositions[value4 + 2] = netRestPosition2;
        continue;
      }
      const ratio = Math.floor(index6 / netColumns) / (netRows - 1);
      const position = positions[value4];
      const position2 = positions[value4 + 1];
      const position3 = positions[value4 + 2];
      const value8 = (position - previousPositions[value4]) * .986;
      const value9 = (position2 - previousPositions[value4 + 1]) * .986;
      const value10 = (position3 - previousPositions[value4 + 2]) * .986;
      previousPositions[value4] = position;
      previousPositions[value4 + 1] = position2;
      previousPositions[value4 + 2] = position3;
      const value11 = 46;
      const value12 = netTickSeconds * netTickSeconds;
      positions[value4] = position + value8 + ((value6 - position) * value11 + wind * ratio) * value12;
      positions[value4 + 1] = position2 + value9 + ((value7 - position2) * value11 - 3 + activeLift * ratio * ratio * 620) * value12;
      positions[value4 + 2] = position3 + value10 + ((netRestPosition2 - position3) * value11 + wind * .4 * ratio) * value12;
    }
    const ballNearNet = Math.abs(ballX - this.cx) < .6 && Math.abs(ballZ) < .6 && ballY > courtDimensions.rimY - .75 && ballY < courtDimensions.rimY + .3;
    if (ballNearNet) {
      this.awake = Math.max(this.awake, 1.5);
    }
    for (let index7 = 0; index7 < 4; index7++) {
      for (let index8 = 0; index8 < netRestLengths.length; index8++) {
        const netStartOffset = netStartOffsets[index8];
        const netEndOffset = netEndOffsets[index8];
        const value13 = positions[netEndOffset] - positions[netStartOffset];
        const value14 = positions[netEndOffset + 1] - positions[netStartOffset + 1];
        const value15 = positions[netEndOffset + 2] - positions[netStartOffset + 2];
        const value16 = Math.sqrt(value13 * value13 + value14 * value14 + value15 * value15) || 1e-5;
        const netRestLength = netRestLengths[index8];
        const value17 = value16 > netRestLength ? (value16 - netRestLength) / value16 * .5 : (value16 - netRestLength) / value16 * .06;
        if (netStartOffset < netColumns * 3) {
          positions[netEndOffset] -= value13 * value17 * 2;
          positions[netEndOffset + 1] -= value14 * value17 * 2;
          positions[netEndOffset + 2] -= value15 * value17 * 2;
        } else {
          positions[netStartOffset] += value13 * value17;
          positions[netStartOffset + 1] += value14 * value17;
          positions[netStartOffset + 2] += value15 * value17;
          positions[netEndOffset] -= value13 * value17;
          positions[netEndOffset + 1] -= value14 * value17;
          positions[netEndOffset + 2] -= value15 * value17;
        }
      }
      if (!ballNearNet) {
        continue;
      }
      const value18 = ballRadius + .012;
      for (let index9 = netColumns; index9 < netPoints; index9++) {
        const value19 = index9 * 3;
        const value20 = positions[value19] - ballX;
        const value21 = positions[value19 + 1] - ballY;
        const value22 = positions[value19 + 2] - ballZ;
        const value23 = value20 * value20 + value21 * value21 + value22 * value22;
        if (value23 > value18 * value18) {
          continue;
        }
        const value24 = Math.sqrt(value23) || 1e-4;
        const ratio2 = value18 / value24;
        positions[value19] = ballX + value20 * ratio2;
        positions[value19 + 1] = ballY + value21 * ratio2;
        positions[value19 + 2] = ballZ + value22 * ratio2;
        previousPositions[value19 + 1] += (positions[value19 + 1] - velocityY * netTickSeconds - previousPositions[value19 + 1]) * .25;
      }
    }
    this.awake -= netTickSeconds;
  }
}
// Accumulate up to 50 ms, skip interpolation for ball jumps over 2.5 metres in Manhattan distance and upload both nets to one 12 by 16 knot texture for the cord or chain mesh.
class BasketNets {
  mesh;
  cloth = [new NetCloth(courtDimensions.hoopX), new NetCloth(-courtDimensions.hoopX)];
  data = new Float32Array(netPoints * 2 * 4);
  tex;
  px = {
    value: 1080
  };
  lampL = {
    value: [new Color(0, 0, 0), new Color(0, 0, 0)]
  };
  acc = 0;
  bx = 0;
  by = 9;
  bz = 0;
  constructor(options, lit) {
    const isChain = options.kind === "chain";
    this.tex = new DataTexture(this.data, netColumns, netRows * 2, RGBAFormat, FloatType);
    this.write();
    const cordsPerNet = netLinks.length;
    const cordAttributes = new Float32Array(cordsPerNet * 2 * 4 * 4);
    const triangleIndices = new Uint16Array(cordsPerNet * 2 * 6);
    for (let index6 = 0; index6 < 2; index6++) {
      netLinks.forEach(([item, item2], index7) => {
        const value4 = index6 * cordsPerNet + index7;
        const value5 = Math.floor(item / netColumns + index6 * netRows) * 16 + item % netColumns;
        const value6 = Math.floor(item2 / netColumns + index6 * netRows) * 16 + item2 % netColumns;
        cordAttributes.set([value5, value6, 0, -1, value5, value6, 0, 1, value5, value6, 1, 1, value5, value6, 1, -1], value4 * 16);
        triangleIndices.set([value4 * 4, value4 * 4 + 1, value4 * 4 + 2, value4 * 4, value4 * 4 + 2, value4 * 4 + 3], value4 * 6);
      });
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(cordsPerNet * 2 * 4 * 3), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(cordsPerNet * 2 * 4 * 3).fill(1), 3));
    geometry.setAttribute("aCord", new BufferAttribute(cordAttributes, 4));
    geometry.setIndex(new BufferAttribute(triangleIndices, 1));
    const material = createStageMaterial({
      paint: 0,
      roughness: isChain ? .35 : .85,
      metalness: isChain ? .75 : 0,
      side: DoubleSide,
      transparent: true
    });
    material.depthWrite = false;
    material.forceSinglePass = true;
    const netUniforms = {
      tKnots: {
        value: this.tex
      },
      uNetA: {
        value: newColor(options.color ?? (isChain ? "#b9bdc4" : "#f3ead8"))
      },
      uNetB: {
        value: newColor(options.tip ?? options.color ?? (isChain ? "#b9bdc4" : "#f3ead8"))
      },
      uNetW: {
        value: isChain ? .0105 : .0062
      },
      uNetL: this.lampL,
      uNetPx: this.px,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uLit: lit
    };
    modifyShader(material, `net:${isChain}`, material2 => {
      Object.assign(material2.uniforms, netUniforms);
      material2.vertexShader = material2.vertexShader.replace(...appendChunk("common", `
          attribute vec4 aCord; uniform sampler2D tKnots; uniform float uNetW, uNetPx; uniform vec3 uNetL[ 2 ];
          varying vec4 vCord; varying vec3 vCordS, vCordL; varying float vCordA;
          vec3 kKnot( float i ) { return texelFetch( tKnots, ivec2( int( mod( i, 16.0 ) ), int( i / 16.0 ) ), 0 ).xyz; }`)).replace(...appendChunk("begin_vertex", `
          vec3 cA = kKnot( aCord.x ), cB = kKnot( aCord.y ), cD = cB - cA; transformed = mix( cA, cB, aCord.z );
          vec3 toCam = cameraPosition - transformed; float cDist = length( toCam );
          vec3 cS = cross( cD, toCam ); cS /= max( length( cS ), 1e-5 );
          // Never thinner than about a pixel; the rest is made up with transparency.
          float px = cDist * 2.0 / ( projectionMatrix[ 1 ][ 1 ] * uNetPx ), w = max( uNetW, px * 0.62 );
          transformed += cS * aCord.w * w; vCordA = uNetW / w;
          vCord = vec4( aCord.w, aCord.z * length( cD ), floor( aCord.x / 16.0 ) + aCord.z, px ); vCordS = normalize( ( viewMatrix * vec4( cS, 0.0 ) ).xyz );
          vCordL = uNetL[ aCord.x >= 128.0 ? 1 : 0 ];`));
      material2.fragmentShader = material2.fragmentShader.replace(...appendChunk("common", `uniform vec3 uNetA, uNetB, uLightsColor; uniform float uLit; varying vec4 vCord; varying vec3 vCordS, vCordL; varying float vCordA; ${latticeNoiseGLSL}`)).replace(...appendChunk("color_fragment", isChain ? `
          // Links: every other one seen edge-on.
          float cu = vCord.x, s = vCord.y / 0.021, odd = mod( floor( s ), 2.0 ), f = fract( s ) - 0.5, aaC = vCord.w / 0.0105;
          float ring = abs( length( vec2( cu * 0.95, f * 1.25 ) ) - 0.62 ) - 0.24, bar = max( abs( cu ) - 0.26, abs( f ) - 0.75 );
          float cov = 1.0 - smoothstep( -aaC, aaC * 0.6, mix( ring, bar, odd ) );
          diffuseColor.rgb = mix( uNetA, uNetB, smoothstep( 4.5, 7.0, mod( vCord.z, 8.0 ) ) ); diffuseColor.a = mix( cov, 0.62, smoothstep( 0.35, 1.1, aaC ) ) * vCordA;` : `
          float cu = vCord.x, tw = sin( vCord.y * 620.0 + cu * 2.4 ), fine = 1.0 - smoothstep( 0.0008, 0.003, vCord.w );
          diffuseColor.rgb = mix( uNetA, uNetB, smoothstep( 4.5, 6.5, mod( vCord.z, 8.0 ) ) ) * ( 1.0 - fine * 0.22 * ( 0.5 - 0.5 * tw ) );
          diffuseColor.a = vCordA;`)).replace(...appendChunk("normal_fragment_maps", "normal = normalize( vCordS * vCord.x * 0.9 + normalize( vViewPosition ) * sqrt( max( 0.0, 1.0 - vCord.x * vCord.x * 0.81 ) ) );")).replace(...appendChunk("emissivemap_fragment", "totalEmissiveRadiance += diffuseColor.rgb * vCordL * ( 1.0 - 0.97 * uLightsOut );")).replace(...prependChunk("opaque_fragment", "outgoingLight += uLightsColor * uLightsOut * uLit * ( 1.5 - 0.17 * mod( vCord.z, 8.0 ) );"));
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.name = "nets";
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.renderOrder = 4;
  }
  setLight(sideIndex, red, green, blue) {
    this.lampL.value[sideIndex].setRGB(red, green, blue);
  }
  write() {
    for (let index6 = 0; index6 < 2; index6++) {
      const value4 = this.cloth[index6].p;
      for (let index7 = 0; index7 < netPoints; index7++) {
        const value5 = (index6 * netPoints + index7) * 4;
        this.data[value5] = value4[index7 * 3];
        this.data[value5 + 1] = value4[index7 * 3 + 1];
        this.data[value5 + 2] = value4[index7 * 3 + 2];
      }
    }
    this.tex.needsUpdate = true;
  }
  update(deltaSeconds, time, ball) {
    this.acc = Math.min(this.acc + deltaSeconds, .05);
    const stepCount = Math.floor(this.acc / netTickSeconds);
    if (!stepCount) {
      return;
    }
    this.acc -= stepCount * netTickSeconds;
    if (Math.abs(ball.x - this.bx) + Math.abs(ball.y - this.by) + Math.abs(ball.z - this.bz) > 2.5) {
      this.bx = ball.x;
      this.by = ball.y;
      this.bz = ball.z;
    }
    const ballVelocityY = (ball.y - this.by) / (stepCount * netTickSeconds);
    for (let index6 = 1; index6 <= stepCount; index6++) {
      const ratio = index6 / stepCount;
      const value4 = this.bx + (ball.x - this.bx) * ratio;
      const value5 = this.by + (ball.y - this.by) * ratio;
      const value6 = this.bz + (ball.z - this.bz) * ratio;
      for (const item of this.cloth) {
        if (item.awake > 0 || Math.abs(value4 - item.cx) < 1 || index6 & 1) {
          item.step(value4, value5, value6, ballVelocityY, time);
        }
      }
    }
    this.bx = ball.x;
    this.by = ball.y;
    this.bz = ball.z;
    this.write();
  }
  dispose() {
    this.tex.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
const glassWidth = courtDimensions.boardHalfW * 2;
const glassHeight = courtDimensions.boardY1 - courtDimensions.boardY0;
const glassMidpoint = (courtDimensions.boardY0 + courtDimensions.boardY1) / 2;
const glassX = courtDimensions.boardX;
const glassThickness = courtDimensions.boardThickness;
const glassRimOffset = courtDimensions.rimY + .03 - glassMidpoint;
const shardCount = 19;
const crackRadii = [0, .11, .25, .44, .7, 1.02, 1.7];
// Clip a shard polygon against the four edges in board-centred coordinates and discard it if fewer than three vertices survive.
function clipToBackboard(polygon) {
  for (const [item, item2] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
    const ratio = (item ? glassHeight : glassWidth) / 2;
    const items = [];
    polygon.forEach((item3, index) => {
      const value = polygon[(index + 1) % polygon.length];
      const value2 = ratio - item3[item] * item2;
      const value3 = ratio - value[item] * item2;
      if (value2 >= 0) {
        items.push(item3);
      }
      if (value2 >= 0 != value3 >= 0) {
        const ratio2 = value2 / (value2 - value3);
        items.push([item3[0] + (value[0] - item3[0]) * ratio2, item3[1] + (value[1] - item3[1]) * ratio2]);
      }
    });
    polygon = items;
    if (polygon.length < 3) {
      return [];
    }
  }
  return polygon;
}
// Jitter 19 radial cuts around a point 3 cm above the rim using the board seed and keep clipped cells whose signed double area exceeds 0.00004 square metres.
function fractureBoard(seed) {
  const rng = new SeededRandom(seed);
  const spokeAngles = Array.from({
    length: shardCount
  }, (first, second) => (second + (rng.next() - .5) * .56) / shardCount * Math.PI * 2);
  const radiiBySpoke = spokeAngles.map(() => crackRadii.map((item, index3) => index3 && index3 < crackRadii.length - 1 ? item * (1 + (rng.next() - .5) * .36) : item));
  const pointOnSpoke = (first, second) => [Math.cos(spokeAngles[first]) * radiiBySpoke[first][second], glassRimOffset + Math.sin(spokeAngles[first]) * radiiBySpoke[first][second]];
  const shards = [];
  for (let index = 0; index < shardCount; index++) {
    const value = (index + 1) % shardCount;
    for (let index2 = 0; index2 < crackRadii.length - 1; index2++) {
      const values = clipToBackboard(index2 ? [pointOnSpoke(index, index2), pointOnSpoke(index, index2 + 1), pointOnSpoke(value, index2 + 1), pointOnSpoke(value, index2)] : [pointOnSpoke(index, 0), pointOnSpoke(index, 1), pointOnSpoke(value, 1)]);
      let result = 0;
      values.forEach((item, index3) => {
        const value2 = values[(index3 + 1) % values.length];
        result += item[0] * value2[1] - value2[0] * item[1];
      });
      if (result > 4e-5) {
        shards.push(values);
      }
    }
  }
  return shards;
}
const glassVertexChunks = {
  common: `
    attribute vec4 aCell; varying vec4 vPiece; uniform vec3 uBreak;
    mat3 pcRot; vec3 pcOff, pcPiv;
    float pcHash( float n ) { return fract( sin( n * 127.1 + 3.7 ) * 43758.5453 ); }
    mat3 pcTurn( vec3 k, float a ) {
      float c = cos( a ), s = sin( a ), o = 1.0 - c;
      return mat3( c + k.x * k.x * o, k.y * k.x * o + k.z * s, k.z * k.x * o - k.y * s, k.x * k.y * o - k.z * s, c + k.y * k.y * o, k.z * k.y * o + k.x * s, k.x * k.z * o + k.y * s, k.y * k.z * o - k.x * s, c + k.z * k.z * o );
    }
    /** Where this piece is, seconds after the board broke. aCell: middle of the piece (y, z), its number, 0 middle .. 1 edge. */
    void pcFly() {
      float side = uBreak.z, id = aCell.z, h1 = pcHash( id ), h2 = pcHash( id + 31.0 ), h3 = pcHash( id + 57.0 ), h4 = pcHash( id + 83.0 );
      vec2 from = vec2( aCell.y, aCell.x - ${(glassMidpoint + glassRimOffset).toFixed(3)} ); float d = length( from );
      pcPiv = vec3( side * ${(glassX + glassThickness / 2).toFixed(3)}, aCell.x, aCell.y ); pcOff = vec3( 0.0 ); pcRot = mat3( 1.0 );
      vPiece = vec4( aCell.w, id, d, 0.0 );
      // The break runs outward, faster than anybody can see but not at once.
      float t = uBreak.x - d * 0.05 - h1 * 0.03;
      if ( uBreak.x < 0.0 || t <= 0.0 ) return;
      vec2 dir = from / max( d, 0.06 );
      float sp = mix( 4.4, 1.3, min( d, 1.0 ) ) * ( 0.5 + 0.9 * h2 );
      // Most of it comes down on the court, some of it behind the board.
      vec3 v = vec3( -side * ( h3 * 3.6 - 0.9 ), dir.y * sp + 0.7, dir.x * sp );
      float drop = pcPiv.y - 0.035, land = ( v.y + sqrt( v.y * v.y + 19.6 * drop ) ) / 9.8, a = min( t, land ), b = max( t - land, 0.0 );
      pcOff = vec3( v.x * a, v.y * a - 4.9 * a * a, v.z * a );
      float up = 1.0 + 1.3 * h4, c = min( b, up / 4.9 );
      pcOff.y += up * c - 4.9 * c * c; pcOff.xz += v.xz * 0.2 * ( 1.0 - exp( -b * 5.0 ) );
      mat3 fly = pcTurn( normalize( vec3( h2 - 0.5, h3 - 0.5, h4 - 0.5 ) + 1e-3 ), ( 3.0 + 9.0 * h1 ) * a );
      float w = h2 * 6.2832; vec3 p = vec3( 0.0, h3 > 0.5 ? 1.0 : -1.0, 0.0 ), q = vec3( cos( w ), 0.0, sin( w ) );
      float k = smoothstep( 0.0, 0.14, b );
      pcRot = fly * ( 1.0 - k ) + mat3( p, q, cross( p, q ) ) * k;
      vPiece.w = 1.0 - k;
    }`,
  normal: "pcFly(); objectNormal = pcRot * objectNormal;",
  position: "transformed = pcPiv + pcOff + pcRot * ( transformed - pcPiv );"
};
const glassFragmentChunks = {
  common: "varying vec4 vPiece; uniform vec3 uBreak; float bCrack; float pcHash( float n ) { return fract( sin( n * 127.1 + 3.7 ) * 43758.5453 ); }",
  color: (first, second) => `
    bCrack = 0.0;
    if ( uBreak.x >= 0.0 || uBreak.y > 0.0 ) {
      float px = max( fw.x, fw.y ), dm = ( 1.0 - vPiece.x ) / max( length( vec2( dFdx( vPiece.x ), dFdy( vPiece.x ) ) ), 1e-5 ) * px;
      float r = distance( bq, vec2( 0.0, ${glassRimOffset.toFixed(3)} ) ), lim = uBreak.y * ( 0.65 + 0.7 * pcHash( vPiece.y + 11.0 ) );
      // Not every cut opens, or it would be a net and not a crack.
      float open = uBreak.x >= 0.0 ? 1.0 : smoothstep( lim, lim - 0.1, r ) * step( 0.2, pcHash( vPiece.y + 7.0 ) );
      float wd = mix( 0.006, 0.0022, saturate( r / 1.2 ) ), ink = open * ( 1.0 - smoothstep( wd * 2.4, wd * 2.4 + px, dm ) );
      bCrack = open * ( 1.0 - smoothstep( wd, wd + px * 0.8, dm ) );
      ${second ? "if ( uBreak.x >= 0.0 ) a = max( a, 0.3 );" : ""}
      col = mix( col, vec3( 0.03, 0.035, 0.045 ), ink * 0.7 ); a = mix( a, 0.85, ink * 0.7 );
      col = mix( col, ${first}, bCrack ); a = mix( a, 1.0, bCrack );
    }`,
  light: value => `
    outgoingLight += uLightsColor * bCrack * 2.4 * uLightsOut;
    ${value ? `if ( vPiece.w > 0.0 ) {
      float gl = vPiece.w * smoothstep( 0.86, 1.0, abs( dot( normalize( normal ), geometryViewDir ) ) );
      outgoingLight += gl * mix( vec3( 0.95, 0.93, 0.88 ), uLightsColor * 1.8, uLightsOut ); diffuseColor.a = max( diffuseColor.a, gl * 0.85 );
    }` : ""}`
};
// Bind both faces to per-shard pivots, preserve crack and break state across replay cuts and allow a win within 0.4 seconds of a tier 5 hit (tier 4 if already cracked) to shatter the pane.
class BreakableGlass {
  constructor(side) {
    this.s = side;
    this.state.value.z = side;
  }
  state = {
    value: new Vector3(-1, 0, 1)
  };
  cells = [];
  mesh = null;
  t = -1;
  reach = 0;
  hitT = 9;
  great = 0;
  before = 0;
  kept = null;
  build(layer, seed) {
    const shards = fractureBoard(seed);
    for (const item of [false, true]) {
      const value4 = item ? glassX + glassThickness : glassX;
      const value5 = item ? 1 : -1;
      layer.begin({}, -1, 1);
      shards.forEach((values, index6) => {
        const items = [0, 0];
        for (const value6 of values) {
          items[0] += value6[0] / values.length;
          items[1] += value6[1] / values.length;
        }
        const apply = (first, second) => {
          this.cells.push(glassMidpoint + items[1], items[0] * this.s, index6, second);
          return layer.v(value4, glassMidpoint + first[1], first[0], value5, 0, 0, first[0] / glassWidth + (item ? 2.5 : .5), first[1] / glassHeight + .5);
        };
        const value7 = apply(items, 0);
        const length = values.length;
        for (const value8 of values) {
          apply(value8, 1);
        }
        for (let index7 = 0; index7 < length; index7++) {
          const value9 = value7 + 1 + index7;
          const value10 = value7 + 1 + (index7 + 1) % length;
          if (item) {
            layer.tri(value7, value10, value9);
          } else {
            layer.tri(value7, value9, value10);
          }
        }
      });
      layer.end();
    }
  }
  bind(boardMesh) {
    if (boardMesh) {
      this.mesh = boardMesh;
      boardMesh.geometry.setAttribute("aCell", new BufferAttribute(new Float32Array(this.cells), 4));
      boardMesh.frustumCulled = false;
      this.cells.length = 0;
    }
  }
  hit(tier) {
    this.hitT = 0;
    this.great = tier;
    this.before = this.reach;
    if (tier >= 5) {
      this.reach = this.reach ? Math.min(1.35, this.reach + .3) : .58;
    }
  }
  over() {
    if (this.hitT > .4 || this.great < (this.before ? 4 : 5) || this.t >= 0) {
      return false;
    }
    this.t = 0;
    return true;
  }
  get broken() {
    return this.t >= 0;
  }
  set(broken) {
    if (broken === "whole") {
      this.t = -1;
      this.reach = this.before = 0;
      this.kept = null;
      this.great = 0;
    } else {
      if (broken === "before") {
        this.kept = {
          t: this.t,
          reach: this.reach
        };
        this.t = -1;
        this.reach = this.before;
      } else {
        if (this.kept) {
          this.reach = Math.max(this.reach, this.kept.reach);
          if (this.kept.t >= 0 && this.t < 0) {
            this.t = 30;
          }
          this.kept = null;
        }
      }
    }
    const breakUniformValue = this.state.value;
    breakUniformValue.x = this.t;
    breakUniformValue.y = this.reach;
    this.shade();
  }
  update(dt) {
    this.hitT += dt;
    const breakUniformValue = this.state.value;
    if (this.t >= 0) {
      if (breakUniformValue.x < 0) {
        this.shade();
      }
      this.t += dt;
    }
    breakUniformValue.x = this.t;
    breakUniformValue.y += (this.reach - breakUniformValue.y) * Math.min(1, dt * 28);
    if (breakUniformValue.y < .001) {
      breakUniformValue.y = 0;
    }
  }
  shade() {
    if (this.mesh) {
      this.mesh.castShadow = this.t < 0;
    }
  }
}
const boardFaceX = courtDimensions.boardX;
const boardDepth = courtDimensions.boardThickness;
const boardCenterY = (courtDimensions.boardY0 + courtDimensions.boardY1) / 2;
const boardHeight = courtDimensions.boardY1 - courtDimensions.boardY0;
const boardWidth = courtDimensions.boardHalfW * 2;
const rimHeight = courtDimensions.rimY;
const basketX = courtDimensions.hoopX;
// Connect the steel frame behind the board to a common support joint with four pipes on the moving arm layer.
function addBoardFrame(support, depth, radius = .028) {
  const frameX = boardFaceX + boardDepth + .03;
  const postOffsetZ = .72;
  const armLayer = support.arm;
  const pipeOptions = {
    color: support.steel,
    sides: 8
  };
  for (const item of [boardCenterY - .36, boardCenterY + .36]) {
    armLayer.box(.05, .06, boardWidth * .94, {
      at: [frameX, item, 0],
      color: support.steel,
      bevel: .01
    });
  }
  for (const item2 of [-postOffsetZ, postOffsetZ]) {
    armLayer.box(.05, boardHeight * .9, .06, {
      at: [frameX, boardCenterY, item2],
      color: support.steel,
      bevel: .01
    });
    armLayer.pipe([frameX, boardCenterY + .36, item2], depth, radius, pipeOptions);
    armLayer.pipe([frameX, boardCenterY - .36, item2], depth, radius, pipeOptions);
  }
}
// Place spherical bolt heads at the signed Y and Z offsets from the mount centre on the supplied fixed or moving layer.
const addBolts = (layer, center, halfWidth, halfHeight, radius = .022) => {
  for (const item of [-halfHeight, halfHeight]) {
    for (const item2 of [-halfWidth, halfWidth]) {
      layer.sphere(radius, {
        at: [center[0], center[1] + item, center[2] + item2],
        color: "#8d8f94",
        sides: 6
      });
    }
  }
};
// Wrap the fixed gooseneck pole in a 1.75 metre accent pad with three dark bands on the court's satin layer.
function addPolePadding(support, x, radius) {
  const satinLayer = support.c.std("satin");
  satinLayer.cyl(radius, radius, 1.75, {
    at: [x, .12, 0],
    color: scaleColor(support.accent, .75),
    top: support.accent,
    sides: 16,
    bevel: .03,
    foot: .4
  });
  for (const item of [.42, .98, 1.54]) {
    satinLayer.cyl(radius + .008, radius + .008, .05, {
      at: [x, item, 0],
      color: "#17161a",
      sides: 16,
      cap: "none"
    });
  }
}
// Build each support style on the fixed court and moving arm layers and return its pivot in positive-X coordinates for mirroring by the hoop pair.
const basketSupports = {
  gooseneck(support, hoopSpec) {
    const poleX = hoopSpec.poleX ?? 14.35;
    const braceJoint = [12.15, 3.62, 0];
    support.fixed.box(.62, .05, .62, {
      at: [poleX, .025, 0],
      color: support.steel,
      bevel: .012
    });
    addBolts(support.fixed, [poleX + .24, .05, 0], .24, 0);
    addBolts(support.fixed, [poleX - .24, .05, 0], .24, 0);
    support.fixed.pipe([poleX, 0, 0], [poleX, 2.55, 0], .092, {
      color: support.steel,
      sides: 16,
      foot: .5
    });
    support.fixed.cyl(.115, .115, .16, {
      at: [poleX, 2.42, 0],
      color: scaleColor(support.steel, .8),
      sides: 16,
      bevel: .02
    });
    support.arm.tube(smoothPath([[poleX, 2.55, 0], [poleX, 3, 0], [poleX - .18, 3.5, 0], [poleX - .75, 3.72, 0], [12.9, 3.7, 0], braceJoint], 22), .082, {
      color: support.steel,
      sides: 14
    });
    support.arm.sphere(.12, {
      at: braceJoint,
      color: support.steel,
      sides: 12
    });
    support.arm.pipe([poleX - .02, 2.75, 0], [12.7, 3.62, 0], .03, {
      color: support.steel
    });
    addBoardFrame(support, braceJoint);
    addPolePadding(support, poleX, .19);
    return [poleX, 2.6, 0];
  },
  pole(support, hoopSpec) {
    const poleX = hoopSpec.poleX ?? 14.35;
    const braceJoint = [12.3, 3.5, 0];
    support.fixed.cyl(.36, .3, .22, {
      at: [poleX, 0, 0],
      color: "#8f8a82",
      sides: 14,
      bevel: .03
    });
    support.fixed.pipe([poleX, 0, 0], [poleX, 4.05, 0], .085, {
      color: support.steel,
      sides: 14,
      foot: .5
    });
    support.fixed.sphere(.1, {
      at: [poleX, 4.08, 0],
      color: support.accent,
      sides: 10
    });
    support.arm.pipe([poleX, 3.86, 0], [11.7, 3.74, 0], .05, {
      color: support.steel,
      sides: 10
    });
    support.arm.pipe([poleX, 2.7, 0], [11.7, 3.2, 0], .045, {
      color: support.steel,
      sides: 10
    });
    support.arm.pipe([poleX, 2.75, 0], [12.9, 3.8, 0], .03, {
      color: support.steel
    });
    addBoardFrame(support, braceJoint);
    return [poleX, 3.4, 0];
  },
  wall(support, hoopSpec) {
    const wallX = hoopSpec.poleX ?? 13.98;
    const braceJoint = [12.5, boardCenterY, 0];
    for (const item of [-.55, .55]) {
      support.fixed.box(.06, 1.5, .2, {
        at: [wallX, 3.55, item],
        color: support.steel,
        bevel: .012
      });
      addBolts(support.fixed, [wallX - .04, 3.55, item], .05, .6);
      support.arm.pipe([wallX, 4.05, item], [boardFaceX + boardDepth, 3.82, item * 1.2], .036, {
        color: support.steel
      });
      support.arm.pipe([wallX, 3.05, item], [boardFaceX + boardDepth, 3.12, item * 1.2], .036, {
        color: support.steel
      });
      support.arm.pipe([wallX, 4.05, item], [boardFaceX + boardDepth + .1, 3.12, item * 1.2], .022, {
        color: support.steel
      });
    }
    support.arm.pipe([wallX, 3.98, -.55], [12.6, 3.88, .62], .02, {
      color: support.steel
    });
    support.arm.pipe([wallX, 3.98, .55], [12.6, 3.88, -.62], .02, {
      color: support.steel
    });
    addBoardFrame(support, braceJoint, .02);
    return [wallX, 3.5, 0];
  },
  chains(support, hoopSpec) {
    const beamY = hoopSpec.beamY ?? 6.4;
    const anchorX = boardFaceX + boardDepth + .05;
    for (const item of [-.8, .8]) {
      for (const [item2, item3] of [[[anchorX, courtDimensions.boardY1, item], [anchorX + .1, beamY, item * 1.05]], [[anchorX, courtDimensions.boardY0 + .1, item], [anchorX + 2.4, beamY, item * 1.4]]]) {
        const distance = Math.hypot(item3[0] - item2[0], item3[1] - item2[1], item3[2] - item2[2]);
        const rounded = Math.round(distance / .1);
        for (let index = 0; index < rounded; index++) {
          const ratio = index / rounded;
          const ratio2 = (index + .86) / rounded;
          const apply = value => [item2[0] + (item3[0] - item2[0]) * value, item2[1] + (item3[1] - item2[1]) * value, item2[2] + (item3[2] - item2[2]) * value];
          support.arm.beam(apply(ratio), apply(ratio2), index % 2 ? .045 : .016, index % 2 ? .016 : .045, {
            color: "#9a9ea6",
            jitter: .15
          });
        }
      }
    }
    addBoardFrame(support, [boardFaceX + .35, boardCenterY, 0], .022);
    return [anchorX + .4, beamY, 0];
  },
  truss(support, hoopSpec) {
    const poleX = hoopSpec.poleX ?? 14.5;
    const steelColor = support.steel;
    const halfWidth = .34;
    const upperRailY = 3.95;
    const lowerRailY = 3.22;
    for (const item of [-halfWidth, halfWidth]) {
      support.arm.beam([poleX, upperRailY, item], [11.62, upperRailY - .12, item], .09, .09, {
        color: steelColor,
        bevel: .012
      });
      support.arm.beam([poleX, lowerRailY, item], [11.62, lowerRailY, item], .09, .09, {
        color: steelColor,
        bevel: .012
      });
      for (let index = 0; index < 5; index++) {
        const value = poleX - .15 - index * .54;
        const value2 = value - .54;
        support.arm.beam([value, lowerRailY, item], [value2, upperRailY - .05, item], .05, .016, {
          color: scaleColor(steelColor, .9)
        });
        support.arm.beam([value, upperRailY - .02, item], [value2, lowerRailY, item], .05, .016, {
          color: scaleColor(steelColor, .9)
        });
        for (const item2 of [lowerRailY, upperRailY - .04]) {
          support.arm.sphere(.026, {
            at: [value2, item2, item + Math.sign(item) * .045],
            color: scaleColor(steelColor, 1.25),
            sides: 6
          });
        }
      }
    }
    for (let index2 = 0; index2 <= 5; index2++) {
      const value3 = poleX - .15 - index2 * .54;
      support.arm.beam([value3, upperRailY - .02 * index2, -halfWidth], [value3, upperRailY - .02 * index2, halfWidth], .05, .05, {
        color: steelColor
      });
      if (index2 < 5) {
        support.arm.beam([value3, upperRailY - .02 * index2, index2 % 2 ? -halfWidth : halfWidth], [value3 - .54, upperRailY - .02 * index2, index2 % 2 ? halfWidth : -halfWidth], .04, .014, {
          color: scaleColor(steelColor, .9)
        });
      }
    }
    addBoardFrame(support, [12.05, boardCenterY, 0], .02);
    return [poleX, 3.6, 0];
  },
  tower(support, hoopSpec) {
    const towerX = hoopSpec.poleX ?? 14.7;
    const fixedLayer = support.fixed;
    const steelColor = support.steel;
    for (const item of [-.85, .85]) {
      fixedLayer.pipe([towerX, 0, item], [towerX, 6.4, item], .09, {
        color: steelColor,
        sides: 12,
        foot: .4
      });
      fixedLayer.pipe([towerX + 2.3, 0, item], [towerX + 2.3, 7.3, item], .09, {
        color: steelColor,
        sides: 12,
        foot: .4
      });
      fixedLayer.pipe([towerX, 2.2, item], [towerX + 2.3, 4.2, item], .045, {
        color: steelColor
      });
      fixedLayer.pipe([towerX, 4.62, item], [12.5, 4.62, item], .06, {
        color: steelColor
      });
      fixedLayer.pipe([towerX, 5.6, item], [12.7, 5.6, item], .028, {
        color: support.accent
      });
      fixedLayer.pipe([12.7, 4.6, item], [12.7, 5.6, item], .028, {
        color: support.accent
      });
      fixedLayer.pipe([towerX + .1, 6.32, item], [towerX + 2.3, 7.3, item], .028, {
        color: support.accent
      });
    }
    fixedLayer.box(4.6, .16, 1.9, {
      at: [towerX, 4.72, 0],
      color: "#e9e4d8",
      bevel: .03
    });
    fixedLayer.box(2.6, .16, 1.9, {
      at: [towerX + 1.2, 6.42, 0],
      color: "#e9e4d8",
      bevel: .03
    });
    fixedLayer.box(3.2, .07, .56, {
      at: [towerX - 1.5, 6.56, 0],
      color: support.accent,
      bevel: .02
    });
    for (let index = .3; index < 7; index += .3) {
      fixedLayer.pipe([towerX + 2.42, index, -.3], [towerX + 2.42, index, .3], .018, {
        color: steelColor,
        sides: 6
      });
    }
    for (const item2 of [-.3, .3]) {
      fixedLayer.pipe([towerX + 2.42, 0, item2], [towerX + 2.42, 7.4, item2], .026, {
        color: steelColor,
        sides: 8
      });
    }
    for (const item3 of [-.62, .62]) {
      support.arm.pipe([12.7, 4.64, item3], [boardFaceX + boardDepth + .04, 3.98, item3], .034, {
        color: steelColor
      });
      support.arm.pipe([13.4, 4.64, item3], [boardFaceX + boardDepth + .04, 3.05, item3], .034, {
        color: steelColor
      });
    }
    addBoardFrame(support, [12.2, boardCenterY + .1, 0], .02);
    return [13.1, 4.64, 0];
  },
  container(support, hoopSpec) {
    const postX = hoopSpec.poleX ?? 15.3;
    const fixedLayer = support.fixed;
    fixedLayer.cyl(.42, .36, .3, {
      at: [postX, 2.6, 0],
      color: "#2a2b30",
      sides: 16,
      bevel: .03
    });
    fixedLayer.box(.44, 1.7, .4, {
      at: [postX, 3.7, 0],
      color: support.steel,
      bevel: .05
    });
    support.arm.prism([[postX + .25, 4.25], [postX + .2, 4.72], [12.4, 4.42], [12.4, 4.12]], .32, {
      color: support.steel,
      bevel: .03
    });
    support.arm.prism([[12.75, 4.45], [12.35, 4.45], [11.95, 3.75], [11.95, 3.15], [12.2, 3.15], [12.3, 3.7]], .26, {
      color: support.steel,
      bevel: .025
    });
    for (let index = 0; index < 5; index++) {
      support.arm.box(.18, .012, .33, {
        at: [12.75 + index * .4, 4.58 + index * .036, 0],
        color: index % 2 ? "#17161a" : support.accent,
        rot: [0, 0, .09]
      });
    }
    support.arm.pipe([postX - .3, 3.3, 0], [13.6, 4.2, 0], .075, {
      color: "#2a2b30",
      sides: 10
    });
    support.arm.pipe([14.4, 3.75, 0], [13.2, 4.3, 0], .045, {
      color: "#d9dce2",
      sides: 10
    });
    addBoardFrame(support, [12, boardCenterY, 0], .024);
    return [postX, 4.3, 0];
  }
};
// Convert hertz to angular frequency and subdivide elapsed seconds to integrate damped velocity before displacement for each hoop motion.
class DampedHinge {
  constructor(hz, damping) {
    this.hz = hz;
    this.damp = damping;
  }
  x = 0;
  v = 0;
  step(dt, target = 0) {
    const angularFrequency = this.hz * Math.PI * 2;
    const substepCount = Math.max(1, Math.ceil(dt * angularFrequency * 1.6));
    const substepSeconds = dt / substepCount;
    for (let index6 = 0; index6 < substepCount; index6++) {
      this.v += (-(this.x - target) * angularFrequency * angularFrequency - 2 * this.damp * angularFrequency * this.v) * substepSeconds;
      this.x += this.v * substepSeconds;
    }
  }
}
// Keep a separate builder, arm, child rim, pane and four motion springs for each end, with side 0 at positive X and side 1 at negative X.
class BasketAssembly {
  constructor(side, frequency, seed) {
    this.side = side;
    this.s = side === 0 ? 1 : -1;
    this.pane = new BreakableGlass(this.s);
    this.sway = new DampedHinge(frequency, .08);
    this.b = new CourtGeometryBuilder(seed);
    this.arm.matrixAutoUpdate = this.ring.matrixAutoUpdate = false;
  }
  s;
  arm = new Group();
  ring = new Group();
  b;
  pivot = [14, 3.5, 0];
  sway;
  rattle = new DampedHinge(8.5, .09);
  twist = new DampedHinge(4.6, .1);
  flex = new DampedHinge(6.8, .1);
  pane;
  hang = 0;
}
const pivotTranslation = new Matrix4();
const pivotInverse = new Matrix4();
const pivotAngles = new Euler();
// Overwrite the matrix with a rotation in radians about the specified XY pivot at Z zero, using the arm pivot for sway and the board mount for rim flex.
const rotateAtPivot = (matrix, x, y, rx, ry, rz) => {
  matrix.makeRotationFromEuler(pivotAngles.set(rx, ry, rz)).premultiply(pivotTranslation.makeTranslation(x, y, 0)).multiply(pivotInverse.makeTranslation(-x, -y, 0));
};
// Expose the two builders in side order, give supports the fixed and moving arm layers, mirror the returned pivot and apply play events to the arm, child rim, pane and net without changing scores.
class Hoops {
  constructor(court, spec) {
    this.c = court;
    this.spec = spec;
    const steelColor = newColor(spec.steel ?? "#3a4654");
    const accentColor = newColor(spec.accent ?? "#c8442c");
    const suspendedByChains = spec.support === "chains";
    this.lit.value = spec.glow ?? 1;
    this.hoops = [new BasketAssembly(0, suspendedByChains ? 1.1 : 3.1, 11), new BasketAssembly(1, suspendedByChains ? 1.1 : 3.1, 12)];
    this.nets = new BasketNets(spec.net ?? {}, this.lit);
    court.root.add(this.nets.mesh);
    for (const hoop of this.hoops) {
      const arm = hoop.b.layer("arm", court.surface({
        roughness: .4,
        metalness: .55,
        paint: .3
      }), {
        cast: true,
        whole: true
      });
      const value4 = hoop.b.layer("board", this.boardMaterial(hoop.side, hoop.pane), {
        cast: true,
        uv: true,
        whole: true,
        renderOrder: 3,
        occlude: false
      });
      const value5 = hoop.b.layer("ring", this.ringMaterial(), {
        cast: true,
        whole: true
      });
      const options = {
        ry: hoop.s > 0 ? 0 : Math.PI
      };
      const options2 = {
        c: court,
        side: hoop.side,
        fixed: court.std("metal"),
        arm,
        steel: steelColor,
        accent: accentColor
      };
      const apply = () => {
        const callback = spec.support ?? "gooseneck";
        const value6 = typeof callback == "function" ? callback(options2) : basketSupports[callback](options2, spec);
        hoop.pivot = [value6[0] * hoop.s, value6[1], 0];
        hoop.pane.build(value4, 40 + hoop.side);
        this.board(arm, steelColor);
        this.ring(value5, arm, newColor(spec.ring ?? "#ff4d14"), steelColor);
      };
      court.b.group(options, () => hoop.b.group(options, apply));
      court.root.add(hoop.arm);
      hoop.arm.add(hoop.ring);
    }
  }
  nets;
  hoops;
  lit = {
    value: 1
  };
  board(arm, steel) {
    const frameColor = (this.spec.board ?? "acrylic") === "wood" ? scaleColor(this.spec.boardColor ?? "#caa36a", .6) : steel;
    const frameThickness = .03;
    for (const item of [courtDimensions.boardY0, courtDimensions.boardY1]) {
      arm.box(boardDepth + .02, frameThickness, boardWidth + frameThickness, {
        at: [boardFaceX + boardDepth / 2, item, 0],
        color: frameColor,
        bevel: .006
      });
    }
    for (const item2 of [-courtDimensions.boardHalfW, courtDimensions.boardHalfW]) {
      arm.box(boardDepth + .02, boardHeight, frameThickness, {
        at: [boardFaceX + boardDepth / 2, boardCenterY, item2],
        color: frameColor,
        bevel: .006
      });
    }
    arm.box(boardDepth + .05, .05, boardWidth + .02, {
      at: [boardFaceX + boardDepth / 2, courtDimensions.boardY0 - .02, 0],
      color: "#1a191e",
      bevel: .015
    });
  }
  ring(ring, arm, color, steel) {
    const rimRadius = courtDimensions.rimR;
    const tubeRadius = courtDimensions.rimTube;
    ring.torus(rimRadius, tubeRadius, {
      at: [basketX, rimHeight, 0],
      color,
      sides: 48,
      tube: 10
    });
    const braceX = boardFaceX - .012;
    for (const item of [-1, 1]) {
      ring.tube(smoothPath([[braceX, rimHeight - .01, item * .07], [basketX + rimRadius + .02, rimHeight - .014, item * .085], [basketX + rimRadius * .72, rimHeight - .016, item * rimRadius * .72], [basketX + rimRadius * .3, rimHeight - .018, item * rimRadius * .97]], 8), .011, {
        color: scaleColor(color, .85),
        sides: 6
      });
      ring.pipe([braceX, rimHeight - .13, item * .06], [basketX + rimRadius + .05, rimHeight - .02, item * .05], .01, {
        color: scaleColor(color, .7),
        sides: 6
      });
    }
    ring.box(.1, .02, .2, {
      at: [boardFaceX - .06, rimHeight, 0],
      color: scaleColor(color, .9),
      bevel: .005
    });
    arm.box(.024, .24, .26, {
      at: [boardFaceX - .012, rimHeight - .03, 0],
      color: scaleColor(steel, .8),
      bevel: .008
    });
    addBolts(arm, [boardFaceX - .026, rimHeight - .03, 0], .095, .085, .013);
    for (let index6 = 0; index6 < 12; index6++) {
      const value4 = index6 / 12 * Math.PI * 2;
      ring.torus(.011, .0035, {
        at: [basketX + Math.cos(value4) * rimRadius, rimHeight - tubeRadius - .006, Math.sin(value4) * rimRadius],
        rot: [Math.PI / 2, -value4, 0],
        color: scaleColor(color, .7),
        sides: 6,
        tube: 3
      });
    }
  }
  ringMaterial() {
    const glowUniform = this.lit;
    return modifyShader(this.c.surface({
      roughness: .38,
      metalness: .15,
      paint: .12,
      cover: undefined,
      streaks: undefined
    }), "ring", material => {
      Object.assign(material.uniforms, {
        uLightsColor: sharedSceneUniforms.uLightsColor,
        uLit: glowUniform
      });
      material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", "uniform float uLit;")).replace(...appendChunk("emissivemap_fragment", "totalEmissiveRadiance += diffuseColor.rgb * 0.22 * ( 1.0 - uLightsOut );")).replace(...prependChunk("opaque_fragment", "outgoingLight += mix( uLightsColor, vec3( 1.0 ), 0.15 ) * uLightsOut * uLit * 2.6;"));
    });
  }
  boardMaterial(side, pane) {
    const hoopSpec = this.spec;
    const boardKind = hoopSpec.board ?? "acrylic";
    const boardColor = newColor(hoopSpec.boardColor ?? {
      acrylic: "#dfe9ee",
      glass: "#d3e4e8",
      wood: "#d9b87c",
      mesh: "#59626b",
      perforated: "#8d969e"
    }[boardKind]);
    const baseOpacity = {
      acrylic: .36,
      glass: .1,
      wood: 1,
      mesh: 1,
      perforated: 1
    }[boardKind];
    const decalWidthPx = 1024;
    const decalHeightPx = Math.round(decalWidthPx * boardHeight / boardWidth);
    const decalTexture = makeCanvasTexture(decalWidthPx, decalHeightPx, value4 => {
      if (hoopSpec.decal) {
        value4.setTransform(decalWidthPx / boardWidth / 100, 0, 0, decalWidthPx / boardWidth / 100, decalWidthPx / 2, decalHeightPx / 2);
        value4.lineJoin = value4.lineCap = "round";
        hoopSpec.decal(value4, side);
      }
    });
    decalTexture.premultiplyAlpha = true;
    decalTexture.colorSpace = NoColorSpace;
    this.c.own(decalTexture);
    const transparent = boardKind !== "wood";
    const isMeshOrPerforated = boardKind === "mesh" || boardKind === "perforated";
    const material = this.c.surface({
      roughness: boardKind === "wood" ? .6 : isMeshOrPerforated ? .42 : .14,
      metalness: isMeshOrPerforated ? .5 : 0,
      paint: boardKind === "wood" ? .4 : 0,
      transparent,
      pattern: boardKind === "wood" ? {
        kind: "plank",
        uv: true,
        size: [boardHeight / 6, 4],
        bump: .5
      } : undefined,
      cover: undefined
    });
    if (boardKind !== "wood") {
      material.defines = {
        ...material.defines,
        USE_UV: ""
      };
    }
    const cutoutShader = boardKind === "mesh" ? `
      vec2 mm = vec2( bq.x + bq.y, bq.x - bq.y ) / 0.045, mf = fwidth( mm ); float bars = max( kPulse( mm.x, 0.24, mf.x ), kPulse( mm.y, 0.24, mf.y ) ); solid = max( bars, frame );` : boardKind === "perforated" ? `
      vec2 mm = bq / 0.05; mm.x += 0.5 * mod( floor( mm.y ), 2.0 ); vec2 mc = fract( mm ) - 0.5; float mf = fwidth( mm.y ), hole = 1.0 - smoothstep( 0.27 - mf, 0.27 + mf, length( mc ) ); solid = max( 1.0 - mix( hole, 0.229, smoothstep( 0.3, 1.0, mf ) ), frame );` : "";
    return modifyShader(material, `board:${boardKind}`, material2 => {
      Object.assign(material2.uniforms, {
        uLightsColor: sharedSceneUniforms.uLightsColor,
        uLit: this.lit,
        tDecal: {
          value: decalTexture
        },
        uBoard: {
          value: new Vector4(boardColor.r, boardColor.g, boardColor.b, baseOpacity)
        },
        uBLine: {
          value: newColor(hoopSpec.boardLines ?? (boardKind === "wood" ? "#f4efe6" : "#ffffff"))
        },
        uBreak: pane.state
      });
      material2.vertexShader = material2.vertexShader.replace(...appendChunk("common", glassVertexChunks.common)).replace(...appendChunk("beginnormal_vertex", glassVertexChunks.normal)).replace(...appendChunk("begin_vertex", glassVertexChunks.position));
      material2.fragmentShader = material2.fragmentShader.replace(...appendChunk("common", "uniform vec3 uBLine; uniform float uLit; uniform sampler2D tDecal; uniform vec4 uBoard; float bLine, bHalo;" + glassFragmentChunks.common)).replace(...appendChunk("color_fragment", `
          {
            float back = step( 1.5, vUv.x ); vec2 uv = vec2( vUv.x - 2.0 * back, vUv.y ), bq = ( uv - 0.5 ) * vec2( ${boardWidth.toFixed(3)}, ${boardHeight.toFixed(3)} ), fw = max( fwidth( bq ), vec2( 1e-5 ) );
            vec4 d = texture( tDecal, uv )${boardKind === "wood" ? " * ( 1.0 - back )" : ""}; vec3 art = pow( d.rgb / max( d.a, 0.004 ), vec3( 2.2 ) );
            // Border, and the shooter's square with its bottom edge level with the ring.
            vec2 e = vec2( ${(boardWidth / 2).toFixed(3)}, ${(boardHeight / 2).toFixed(3)} ) - 0.035 - abs( bq ), s = abs( bq - vec2( 0.0, ${(rimHeight + .235 - boardCenterY).toFixed(3)} ) ) - vec2( 0.295, 0.225 );
            float de = min( e.x, e.y ), ds = max( s.x, s.y );
            float l1 = kLine( e.x, 0.05, fw.x ) * kStep( e.y + 0.025, fw.y ) + kLine( e.y, 0.05, fw.y ) * kStep( e.x + 0.025, fw.x ), l2 = s.x > s.y ? kLine( s.x, 0.045, fw.x ) : kLine( s.y, 0.045, fw.y );
            bLine = clamp( max( l1, l2 ), 0.0, 1.0 )${boardKind === "wood" ? " * ( 1.0 - back )" : ""}; bHalo = exp( -min( abs( de ), abs( ds ) ) * 16.0 );
            float frame = max( bLine, 0.0 ), solid = 1.0;
            ${cutoutShader}
            vec3 col = ${boardKind === "wood" ? "diffuseColor.rgb * uBoard.rgb" : "uBoard.rgb"}; float a = uBoard.a;
            ${transparent && !isMeshOrPerforated ? `// A dark edge keeps white paint readable in front of a white cloud.
            float ink = clamp( max( kLine( e.x, 0.082, fw.x ) * kStep( e.y + 0.041, fw.y ) + kLine( e.y, 0.082, fw.y ) * kStep( e.x + 0.041, fw.x ), s.x > s.y ? kLine( s.x, 0.077, fw.x ) : kLine( s.y, 0.077, fw.y ) ), 0.0, 1.0 ) * 0.6;
            col = mix( col, vec3( 0.03, 0.035, 0.045 ), ink ); a = mix( a, 0.8, ink );` : ""}
            col = mix( col, art, d.a ); a = mix( a, 1.0, d.a * ${boardKind === "glass" ? "0.8" : "1.0"} );
            col = mix( col, uBLine * ${boardKind === "wood" ? "mix( 0.8, 1.0, kNoise( bq * 60.0 ) )" : "1.0"}, bLine ); a = mix( a, 1.0, bLine * 0.95 );
            ${glassFragmentChunks.color(boardKind === "wood" ? "min( uBoard.rgb * 1.5 + 0.06, vec3( 1.0 ) )" : "vec3( 1.0 )", transparent)}
            diffuseColor.rgb = col; diffuseColor.a = ${transparent ? "a * solid" : "1.0"};
          }`)).replace(...appendChunk("emissivemap_fragment", `
          totalEmissiveRadiance += diffuseColor.rgb * ( 0.05 + 0.16 * bLine ) * ( 1.0 - uLightsOut );
          diffuseColor.a = max( diffuseColor.a, bHalo * 0.4 * uLightsOut * uLit );`)).replace(...prependChunk("opaque_fragment", "outgoingLight += ( mix( uLightsColor, vec3( 1.0 ), 0.12 ) * bLine * 1.9 + uLightsColor * bHalo * 0.16 ) * uLightsOut * uLit;" + glassFragmentChunks.light(transparent)));
    });
  }
  get builders() {
    return this.hoops.map(item => item.b);
  }
  occlude(grid) {
    for (const hoop of this.hoops) {
      hoop.b.occlude(grid);
    }
  }
  finish(grid) {
    const netLightRGB = [0, 0, 0];
    for (const hoop of this.hoops) {
      hoop.b.finish(hoop.arm, grid);
      for (const meshe of hoop.b.layer("ring").meshes) {
        hoop.ring.add(meshe);
      }
      hoop.pane.bind(hoop.b.layer("board").meshes[0]);
      netLightRGB[0] = netLightRGB[1] = netLightRGB[2] = 0;
      grid.light(basketX * hoop.s, rimHeight - .3, 0, 0, 1, 0, true, netLightRGB);
      this.nets.setLight(hoop.side, netLightRGB[0] + .02, netLightRGB[1] + .02, netLightRGB[2] + .02);
    }
  }
  onEvent(gameEvent) {
    const hoop = this.hoops[gameEvent.x >= 0 ? 0 : 1];
    const impactStrength = Math.max(0, gameEvent.v);
    const netCloth = this.nets.cloth[hoop.side];
    switch (gameEvent.type) {
      case "net":
        netCloth.swish(Math.min(12, impactStrength));
        break;
      case "rim":
        hoop.flex.v += .35 + Math.min(1.6, impactStrength * .14);
        hoop.rattle.v += .05 + Math.min(.12, impactStrength * .012);
        hoop.twist.v += (gameEvent.z > 0 ? 1 : -1) * Math.min(.05, impactStrength * .006);
        netCloth.kick((hoop.side ? -1 : 1) * .4, -.6, Math.sign(gameEvent.z) * .5);
        break;
      case "board":
        hoop.rattle.v += .12 + Math.min(.3, impactStrength * .03);
        hoop.twist.v += gameEvent.z / courtDimensions.boardHalfW * Math.min(.14, impactStrength * .014);
        break;
      case "dunk":
      case "oop":
        if (gameEvent.type === "oop" && Math.abs(gameEvent.x) < basketX - 2) {
          break;
        }
        hoop.pane.hit(gameEvent.type === "oop" ? 4 : dunks[gameEvent.k]?.tier ?? 0);
        hoop.hang = .24;
        hoop.sway.v += .42;
        hoop.rattle.v += .34;
        hoop.twist.v += (this.c.rng.next() - .5) * .22;
        netCloth.swish(10);
        netCloth.kick(0, -5.5, 0);
        break;
      case "dunkMiss":
        hoop.rattle.v += .4;
        hoop.flex.v += 2;
        hoop.sway.v += .25;
        netCloth.kick(.8 * hoop.s, 1, .4);
        break;
      case "win":
        for (const hoop2 of this.hoops) {
          if (hoop2.pane.over()) {
            hoop2.rattle.v += .8;
            hoop2.sway.v += .5;
          }
        }
        break;
    }
  }
  glass(broken) {
    for (const hoop of this.hoops) {
      hoop.pane.set(broken);
    }
  }
  update(frame) {
    const clampedSeconds = Math.min(frame.dt, .05);
    for (const hoop of this.hoops) {
      hoop.pane.update(clampedSeconds * (frame.pace ?? 1));
      hoop.hang = Math.max(0, hoop.hang - clampedSeconds);
      hoop.sway.step(clampedSeconds, hoop.hang > 0 ? .028 : 0);
      hoop.rattle.step(clampedSeconds);
      hoop.twist.step(clampedSeconds);
      if (hoop.hang > 0) {
        hoop.flex.x += (.2 - hoop.flex.x) * Math.min(1, clampedSeconds * 26);
        hoop.flex.v = 0;
      } else {
        hoop.flex.step(clampedSeconds);
      }
      const value4 = MathUtils.clamp(hoop.sway.x + hoop.rattle.x * .25, -.05, .05);
      rotateAtPivot(hoop.arm.matrix, hoop.pivot[0], hoop.pivot[1], 0, hoop.twist.x * .3, value4 * hoop.s);
      const value5 = MathUtils.clamp(hoop.flex.x, -.1, .22);
      rotateAtPivot(hoop.ring.matrix, boardFaceX * hoop.s, rimHeight - .03, 0, 0, value5 * hoop.s);
      hoop.arm.matrixWorldNeedsUpdate = hoop.ring.matrixWorldNeedsUpdate = true;
      this.nets.cloth[hoop.side].tilt = (value5 + value4) * hoop.s;
    }
    this.nets.px.value = sharedSceneUniforms.uResolution.value.y;
    this.nets.update(frame.dt, frame.time, frame.ball);
  }
  dispose() {
    this.nets.dispose();
  }
}

export { Hoops, addBurst, addCaustics, addHalo, addHaze, addLightCone, addParticles, addSmoke, addSparks, addSteam, finishEffects }
