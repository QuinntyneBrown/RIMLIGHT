// Imports, material and geometry utilities, batching and placement. See issues 042.

import { createNeonMaterial, createStageMaterial } from '../../presentation/studio-materials.js'
import { appendChunk, bumpMappingGLSL, latticeNoiseGLSL, latticeUniforms, modifyShader, prependChunk } from '../../render/geometry.js'
import { sharedSceneUniforms } from '../../render/graphics.js'
import { BackSide, Box3, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Euler, FrontSide, InstancedMesh, InterleavedBuffer, InterleavedBufferAttribute, Matrix3, Matrix4, Mesh, MeshDepthMaterial, Quaternion, ShaderLib, ShapeUtils, Sphere, Vector2, Vector3 } from 'three'
import { SeededRandom, newColor } from '../../presentation/focus.js'
import '../../assets/court.css'
import surfacePatterns from '../../data/courts/shared/primitives/surfacePatterns.json' with {type:'json'}
import swayVertexGLSL from '../../shaders/swayVertexGLSL.glsl?raw'

const bakedLightScale = {
  value: 1
};
const bakedLightRange = 6;
const staggeredRowsGLSL = value => `
  float row = floor( q.y / S.y ); vec2 c = vec2( q.x / S.x + ${value}, q.y / S.y ), id = floor( c ), cw = fq / S;
  joint = max( kPulse( c.x, G / S.x, cw.x ), kPulse( c.y, G / S.y, cw.y ) );
  float r = kHash( id + 3.1 );
  tint *= 1.0 + ( r - 0.5 ) * 2.0 * V; tint *= mix( vec3( 1.0 ), vec3( 0.94, 1.0, 1.08 ), step( 0.7, kHash( id + 9.0 ) ) * V * 2.0 );`;
const surfaceShaders = {
  brick: `${staggeredRowsGLSL("0.5 * mod( row, 2.0 )")} if ( r > 0.93 ) tint *= 0.62; kH = ( 1.0 - joint ) * 0.006 + kNoise( q * 60.0 ) * 0.0015; rgh = 0.04 * joint;`,
  block: `${staggeredRowsGLSL("0.5 * mod( row, 2.0 )")} kH = ( 1.0 - joint ) * 0.006 + kNoise( q * 90.0 ) * 0.0014;`,
  tile: `${staggeredRowsGLSL("0.0")} kH = ( 1.0 - joint ) * 0.003; kTilt = ( kHash2( id ) - 0.5 ) * 0.035 * ( 1.0 - joint ); rgh = joint * 0.6; if ( r > 0.985 ) tint *= 0.7;`,
  stone: `${staggeredRowsGLSL("kHash( vec2( row, 5.0 ) ) * 3.0 + sin( floor( q.y / S.y ) * 7.0 + q.x * 1.7 ) * 0.18")} kH = ( 1.0 - joint ) * 0.014 + kFbm( q * 14.0 ) * 0.012;`,
  plank: `
    float col = floor( q.x / S.x ); vec2 c = vec2( q.x / S.x, q.y / S.y + kHash( vec2( col, 1.0 ) ) ), id = floor( c ), cw = fq / S;
    joint = max( kPulse( c.x, G / S.x, cw.x ), kPulse( c.y, G * 0.6 / S.y, cw.y ) );
    float r = kHash( id + 1.7 ), g = kNoise( vec2( q.x * 90.0 + r * 50.0, q.y * 4.0 + r * 9.0 ) ), g2 = kNoise( vec2( q.x * 26.0 + r * 31.0 + sin( q.y * 2.0 + r * 6.0 ) * 0.6, q.y * 1.1 ) );
    float near = 1.0 - smoothstep( 0.01, 0.05, fq.x );
    tint *= ( 1.0 + ( r - 0.5 ) * 2.0 * V ) * ( 1.0 - 0.22 * near * g - 0.18 * g2 );
    kH = ( 1.0 - joint ) * 0.006 - g * 0.0012 * near;`,
  corrugated: `
    float a = q.x / S.x * PI2, vis = 1.0 - smoothstep( 0.25, 0.8, fq.x / S.x );
    kH = sin( a ) * S.x * 0.16; tint *= 1.0 - 0.32 * vis * ( 0.5 - 0.5 * sin( a ) );`,
  shutter: `
    float c = q.y / S.y, f = fract( c ), cw = fq.y / S.y, vis = 1.0 - smoothstep( 0.3, 0.9, cw );
    joint = kPulse( c, G / S.y, cw ); kH = sin( f * PI ) * S.y * 0.22; tint *= mix( 1.0, 0.72 + 0.42 * f, vis );`,
  panel: `
    vec2 c = q / S, id = floor( c ), f = fract( c ), cw = fq / S;
    joint = max( kPulse( c.x, G / S.x, cw.x ), kPulse( c.y, G / S.y, cw.y ) );
    tint *= 1.0 + ( kHash( id ) - 0.5 ) * 2.0 * V;
    vec2 m = min( f, 1.0 - f ) * S; float e = 0.055, rs = 0.13;
    float dx = length( vec2( m.x - e, ( fract( q.y / rs ) - 0.5 ) * rs ) ), dy = length( vec2( m.y - e, ( fract( q.x / rs ) - 0.5 ) * rs ) );
    float d = min( dx, dy ), rv = 1.0 - smoothstep( 0.012, 0.018, d ), vis = 1.0 - smoothstep( 0.02, 0.07, fq.x );
    kH = ( 1.0 - joint ) * 0.004 + sqrt( max( 0.0, 1.0 - d * d / 0.000324 ) ) * 0.012 * vis; tint *= 1.0 + rv * 0.10 * vis - smoothstep( 0.034, 0.018, d ) * ( 1.0 - rv ) * 0.30 * vis;`,
  concrete: `
    vec2 c = q / S, id = floor( c ), f = fract( c ), cw = fq / S;
    joint = max( kPulse( c.x, G / S.x, cw.x ), kPulse( c.y, G / S.y, cw.y ) ) * 0.7;
    tint *= 1.0 + ( kHash( id ) - 0.5 ) * 2.0 * V;
    vec2 t = ( abs( f - 0.5 ) - 0.28 ) * S; float hole = 1.0 - smoothstep( 0.016, 0.016 + max( 0.006, fq.x ), length( t ) );
    joint = max( joint, hole * ( 1.0 - smoothstep( 0.02, 0.06, fq.x ) ) );
    kH = -joint * 0.006 + kNoise( q * 34.0 ) * 0.0016;`,
  plaster: `
    float n = kFbm( q / S * 1.5 + 7.0 ), n2 = kNoise( q * 9.0 ) * 0.07, lim = 1.0 - G;
    joint = smoothstep( lim - 0.012, lim + 0.012, n + n2 ); float rim = smoothstep( lim - 0.05, lim, n + n2 ) * ( 1.0 - joint );
    tint *= 1.0 + rim * 0.14; kH = ( 1.0 - joint ) * 0.012 + kNoise( q * 40.0 ) * 0.001;`,
  shingle: `
    float row = floor( q.y / S.y ); vec2 c = vec2( q.x / S.x + 0.5 * mod( row, 2.0 ), q.y / S.y ), id = floor( c ), f = fract( c ), cw = fq / S;
    float r = kHash( id + 2.3 ), sc = abs( f.x - 0.5 ) * 2.0; f.y += sc * sc * 0.22;
    joint = max( kPulse( c.x, G / S.x, cw.x ), kLine( ( fract( f.y ) - 0.04 ) * S.y, 0.02, fq.y ) );
    tint *= ( 1.0 + ( r - 0.5 ) * 2.0 * V ) * ( 0.68 + 0.42 * fract( f.y ) ); kH = -fract( f.y ) * 0.03 + ( 1.0 - sc * sc ) * 0.012;`,
  plate: `
    vec2 c = q / S; vec2 id = floor( c ), f = fract( c ) - 0.5; float s = mod( id.x + id.y, 2.0 ) * 2.0 - 1.0;
    f = mat2( 0.7071, 0.7071 * s, -0.7071 * s, 0.7071 ) * f; float d = length( vec2( f.x * 0.42, f.y * 1.9 ) ), vis = 1.0 - smoothstep( 0.2, 0.6, fq.x / S.x );
    float l = 1.0 - smoothstep( 0.13, 0.19, d ); kH = l * 0.003; tint *= 1.0 + l * 0.22 * vis;`
};
function patchSurfaceShader(shader, pattern) {
  shader.fragmentShader = shader.fragmentShader.replace("if ( uPaint > 0.0 ) {", "if ( false ) {");
  if (pattern) {
    return `{
    vec3 q = vRlWorld * uPaintScale;
    float v = ( kNoise( q ) * 0.55 + kNoise( q * 2.03 + 7.1 ) * 0.28 + kNoise( q * 4.1 + 3.7 ) * 0.17 - 0.5 ) * 1.1 + ( kNoise( vec3( q.x * 5.0, q.y * 1.3, q.z * 5.0 ) + 11.0 ) - 0.5 ) * 0.35;
    diffuseColor.rgb *= 1.0 + v * uPaint;
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * ( v > 0.0 ? vec3( 1.06, 1.0, 0.93 ) : vec3( 0.93, 0.98, 1.08 ) ), uPaint );
  }`;
  }
  return "";
}
// Extend a standard material with shared lighting and surface uniforms, key the shader by enabled features and decode square-root lamp RGB and linear occlusion from aLamp when baked.
function makeSurfaceMaterial(options = {}) {
  const material = createStageMaterial({
    paint: .35,
    vertexColors: options.baked ?? true,
    ...options
  });
  const baked = options.baked ?? true;
  const pattern = options.pattern;
  const patternDefaults = pattern ? surfacePatterns[pattern.kind] : null;
  const surfaceUniforms = {
    ...latticeUniforms,
    uLampLevel: bakedLightScale,
    uLightsOut: sharedSceneUniforms.uLightsOut,
    uTime: sharedSceneUniforms.uTime,
    uPatS: {
      value: new Vector2(...(pattern?.size ?? patternDefaults?.size ?? [1, 1]))
    },
    uPatK: {
      value: new Vector3(pattern?.gap ?? patternDefaults?.gap ?? 0, pattern?.vary ?? patternDefaults?.vary ?? 0, pattern?.bump ?? patternDefaults?.bump ?? 0)
    },
    uPatC: {
      value: newColor(pattern?.gapColor ?? patternDefaults?.gapColor ?? "#000000")
    },
    uStreakC: {
      value: newColor(options.streaks?.color ?? "#5a2a12")
    },
    uStreakK: {
      value: new Vector2(options.streaks?.amount ?? 0, options.streaks?.scale ?? 1)
    },
    uCoverC: {
      value: newColor(options.cover?.color ?? "#ffffff")
    },
    uCoverK: {
      value: new Vector2(options.cover?.amount ?? 0, options.cover?.soft ?? .25)
    },
    uWet: {
      value: options.wet ?? 0
    },
    uBackC: {
      value: newColor(options.backlight?.color ?? "#ffffff").multiplyScalar(options.backlight?.amount ?? 0)
    },
    uBackP: {
      value: options.backlight?.power ?? 3
    },
    uSway: {
      value: new Vector3(options.sway?.amp ?? 0, options.sway?.speed ?? 1, options.sway?.flutter ?? .3)
    },
    uLightsColor: sharedSceneUniforms.uLightsColor,
    uThru: {
      value: new Vector2(options.translucent ?? 0, options.uplight ?? 1)
    }
  };
  if (options.translucent) {
    material.side = DoubleSide;
  }
  material.userData.kit = surfaceUniforms;
  const paintEnabled = (options.paint ?? .35) > 0;
  const featureKey = [baked ? "B" : "", paintEnabled ? "A" : "", pattern ? `P${pattern.kind}${pattern.uv ? "u" : ""}` : "", options.streaks ? "S" : "", options.cover ? "C" : "", options.wet ? "W" : "", options.backlight ? "L" : "", options.sway ? "Y" : "", options.translucent ? "T" : "", options.softNormals ? "N" : ""].join("");
  if (pattern?.uv) {
    material.defines = {
      ...material.defines,
      USE_UV: ""
    };
  }
  modifyShader(material, `srf:${featureKey}`, material2 => {
    Object.assign(material2.uniforms, surfaceUniforms);
    material2.vertexShader = material2.vertexShader.replace(...appendChunk("common", `varying vec3 vKN; ${baked ? "attribute vec4 aLamp; centroid varying vec4 vLamp; uniform float uLightsOut, uLampLevel;" : ""} ${options.sway ? swayVertexGLSL : ""}`)).replace(...appendChunk("defaultnormal_vertex", "vKN = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );")).replace("#include <begin_vertex>", `#include <begin_vertex>
        ${baked ? `
        // The breaker takes the lamps down in a sweep, one end of the block to the other.
        float kLo = clamp( uLightsOut * 1.7 - 0.7 * smoothstep( -26.0, 26.0, position.x ), 0.0, 1.0 );
        vLamp = vec4( aLamp.rgb * aLamp.rgb * ${bakedLightRange.toFixed(1)} * uLampLevel * ( 1.0 - 0.98 * kLo ), aLamp.a );` : ""}
        ${options.sway ? `
        #ifdef USE_INSTANCING
          vec3 kW = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz; transformed += ( vec4( kWind( kW, aSway ), 0.0 ) * instanceMatrix ).xyz / dot( instanceMatrix[ 0 ].xyz, instanceMatrix[ 0 ].xyz );
        #else
          transformed += kWind( ( modelMatrix * vec4( transformed, 1.0 ) ).xyz, aSway );
        #endif` : ""}`);
    const value = patchSurfaceShader(material2, paintEnabled);
    material2.fragmentShader = material2.fragmentShader.replace(...appendChunk("common", `
        #define K_LATTICE
        varying vec3 vKN; ${baked ? "centroid varying vec4 vLamp;" : ""}
        uniform vec2 uPatS, uStreakK, uCoverK; uniform vec3 uPatK, uPatC, uStreakC, uCoverC, uBackC, uLightsColor; uniform float uWet, uBackP, uTime; uniform vec2 uThru;
        ${latticeNoiseGLSL}${bumpMappingGLSL}
        float kH, kRgh, kCov; vec2 kTilt;`)).replace(...appendChunk("color_fragment", `
        kH = 0.0; kRgh = 0.0; kCov = 0.0; kTilt = vec2( 0.0 );
        vec3 kN0 = normalize( vKN );
        ${value}
        ${pattern ? `{
          ${pattern.uv ? "vec2 q = vUv;" : `
          vec2 q; vec3 an = abs( kN0 );
          if ( an.y > 0.72 ) q = vRlWorld.xz; else { vec2 t = normalize( vec2( kN0.z, -kN0.x ) ); q = vec2( dot( vRlWorld.xz, t ), vRlWorld.y ); }`}
          vec2 fq = max( fwidth( q ), vec2( 1e-5 ) ), S = uPatS; float G = uPatK.x, V = uPatK.y, joint = 0.0, rgh = 0.0; vec3 tint = vec3( 1.0 );
          ${surfaceShaders[pattern.kind]}
          diffuseColor.rgb = mix( diffuseColor.rgb * tint, uPatC, joint );
          kH *= uPatK.z * ( 1.0 - smoothstep( 0.12, 0.5, max( fq.x / S.x, fq.y / S.y ) ) ); kRgh += rgh;
        }` : ""}
        ${options.streaks ? `{
          float s = kNoise( vec2( dot( vRlWorld.xz, vec2( 1.0, 1.31 ) ) * 7.0, vRlWorld.y * 0.42 ) / uStreakK.y ) * 0.65 + kNoise( vec2( dot( vRlWorld.xz, vec2( 1.0, -0.83 ) ) * 23.0, vRlWorld.y * 1.1 ) / uStreakK.y ) * 0.35;
          float k = smoothstep( 1.0 - uStreakK.x, 1.15 - uStreakK.x * 0.5, s + kNoise( vRlWorld.xy * 1.7 + vRlWorld.z ) * 0.25 ) * step( abs( kN0.y ), 0.9 );
          diffuseColor.rgb = mix( diffuseColor.rgb, uStreakC, k * 0.85 ); kRgh += k * 0.3;
        }` : ""}
        ${options.cover ? `{
          float n = kFbm( vRlWorld.xz * 1.3 + vRlWorld.y ) - 0.5;
          kCov = smoothstep( 1.0 - uCoverK.x - uCoverK.y, 1.0 - uCoverK.x + uCoverK.y, kN0.y + n * 0.55 );
          diffuseColor.rgb = mix( diffuseColor.rgb, uCoverC, kCov ); kH = mix( kH, kNoise( vRlWorld.xz * 9.0 ) * 0.01, kCov );
        }` : ""}
        ${options.wet ? "float kWt = uWet * mix( 0.55, 1.0, smoothstep( 0.2, 0.9, kN0.y ) ) * ( 1.0 - kCov ); diffuseColor.rgb *= 1.0 - 0.38 * kWt;" : ""}
        ${baked ? "diffuseColor.rgb *= mix( 1.0, vLamp.a, 0.4 );" : ""}`)).replace(...appendChunk("roughnessmap_fragment", `roughnessFactor = clamp( roughnessFactor + kRgh${options.cover ? " + kCov * 0.3" : ""}, 0.04, 1.0 ); ${options.wet ? "roughnessFactor = mix( roughnessFactor, 0.16, kWt * 0.85 );" : ""}`)).replace(...appendChunk("normal_fragment_begin", options.softNormals ? `{
          // Seen from below the normal points away; bend it back or all energy goes into a mirror image of the ground.
          vec3 v = normalize( vViewPosition ); normal = normalize( vNormal ); normal = normalize( normal + v * max( 0.0, 0.3 - dot( normal, v ) ) ); nonPerturbedNormal = normal;
        }` : "")).replace(...appendChunk("normal_fragment_maps", pattern || options.cover ? `
        normal = kBump( -vViewPosition, normal, kH, faceDirection );
        ${pattern?.kind === "tile" ? "normal = normalize( normal + ( viewMatrix * vec4( kTilt.x, kTilt.y, kTilt.x, 0.0 ) ).xyz );" : ""}` : "")).replace(...appendChunk("emissivemap_fragment", baked ? "totalEmissiveRadiance += diffuseColor.rgb * vLamp.rgb;" : "")).replace(...prependChunk("opaque_fragment", `
        if ( uLightsOut > 0.003 ) {
          // The court itself becomes the lamp: light from the nearest point of the glowing floor.
          vec3 kq = clamp( vRlWorld, vec3( -12.4, 0.0, -7.0 ), vec3( 12.4, 0.0, 7.0 ) ) - vRlWorld; float kd = max( dot( kq, kq ), 0.02 );
          outgoingLight += diffuseColor.rgb * uLightsColor * ( uLightsOut * uThru.y * 0.2 * saturate( dot( kN0, kq / sqrt( kd ) ) * 0.8 + 0.22 ) / ( 1.0 + kd * 0.05 ) );
        }`)).replace(...appendChunk("lights_fragment_maps", baked ? "irradiance *= vLamp.a; iblIrradiance *= vLamp.a; radiance *= vLamp.a * vLamp.a;" : "")).replace("#include <opaque_fragment>", `${options.translucent ? `
        #if NUM_DIR_LIGHTS > 0
          outgoingLight += diffuseColor.rgb * directionalLights[ 0 ].color * uThru.x * ( 0.22 * saturate( dot( -normal, directionalLights[ 0 ].direction ) ) + 0.5 * pow( saturate( dot( -geometryViewDir, directionalLights[ 0 ].direction ) ), 4.0 ) );
        #endif` : ""}
        ${options.backlight ? "outgoingLight += uBackC * pow( 1.0 - saturate( dot( normal, geometryViewDir ) ), uBackP ) * ( 0.35 + 0.65 * saturate( kN0.y * 0.5 + 0.6 ) ) * ( 1.0 - uLightsOut * 0.95 );" : ""}
#include <opaque_fragment>`);
  });
  return material;
}
const glowModes = {
  steady: 0,
  flicker: 1,
  chase: 2,
  beat: 3,
  blink: 4,
  twinkle: 5
};
// Force a single pass for additive glow and optionally read effect mode, phase, blackout survival and team tint from the four aFx components.
function makeGlowMaterial(options = {}) {
  const useVertexEffects = options.fx ?? true;
  const material = createNeonMaterial({
    vertexColors: useVertexEffects,
    survives: 1,
    ...options
  });
  if (options.additive) {
    material.forceSinglePass = true;
  }
  if (useVertexEffects) {
    return modifyShader(material, "gfx", material2 => {
      Object.assign(material2.uniforms, {
        uTime: sharedSceneUniforms.uTime,
        uBeat: sharedSceneUniforms.uBeat,
        uHype: sharedSceneUniforms.uHype,
        uLightsColor: sharedSceneUniforms.uLightsColor
      });
      material2.vertexShader = material2.vertexShader.replace(...appendChunk("common", `
        attribute vec4 aFx; uniform float uTime, uBeat, uHype, uLightsOut; varying vec2 vGfx;
        ${latticeNoiseGLSL}
        float kFx( float m, float p ) {
          if ( m < 0.5 ) return 1.0;
          // A tired tube: hums, and now and then stutters.
          if ( m < 1.5 ) { float t = uTime + p * 37.0, bad = step( 0.82, kHash( floor( t * 0.45 ) + p * 91.0 ) ); return mix( 0.97 + 0.03 * sin( t * 47.0 ), step( 0.4, kHash( floor( t * 17.0 ) + p * 13.0 ) ) * 0.85 + 0.12, bad ); }
          if ( m < 2.5 ) return 0.16 + 0.84 * smoothstep( 0.42, 0.62, 1.0 - abs( fract( p - uTime * 0.8 ) - 0.5 ) * 2.0 );
          if ( m < 3.5 ) return 0.5 + 0.5 * exp( -fract( uBeat * 4.0 + p ) * 3.5 ) * ( 0.6 + 0.6 * uHype );
          if ( m < 4.5 ) return 0.05 + 0.95 * smoothstep( 0.55, 0.75, sin( uTime * 2.2 + p * 6.28 ) );
          return 0.35 + 0.65 * kNoise( vec2( uTime * 1.6 + p * 53.0, p * 17.0 ) );
        }`)).replace(...appendChunk("begin_vertex", `
        float kOut = clamp( uLightsOut * 1.7 - 0.7 * smoothstep( -26.0, 26.0, position.x ), 0.0, 1.0 );
        vGfx = vec2( kFx( aFx.x, aFx.y ) * mix( 1.0, aFx.z, kOut ), aFx.w * uLightsOut );`));
      material2.fragmentShader = material2.fragmentShader.replace(...appendChunk("common", "varying vec2 vGfx; uniform vec3 uLightsColor;")).replace(...appendChunk("color_fragment", "diffuseColor.rgb = mix( diffuseColor.rgb, uLightsColor * max( max( diffuseColor.r, diffuseColor.g ), diffuseColor.b ), vGfx.y ) * vGfx.x;"));
    });
  }
  return material;
}
const occlusionRayCount = 14;
const occlusionDirections = new Float32Array(occlusionRayCount * 3);
for (let index = 0; index < occlusionRayCount; index++) {
  const magnitude = Math.sqrt((index + .5) / occlusionRayCount);
  const value = index * 2.399963;
  occlusionDirections.set([magnitude * Math.cos(value), magnitude * Math.sin(value), Math.sqrt(1 - magnitude * magnitude)], index * 3);
}
const occlusionDistances = [.5, 1.05, 1.75, 2.7, 4];
const sampleCacheSize = 10;
const maxSampleLights = 24;
const sampleRadiusSquared = .15 * .15;
// Trace lamp visibility and ambient occlusion through a voxel grid, reuse nearby vertex samples and encode square-root RGB and linear occlusion into vertex or filtered floor bytes.
class OcclusionGrid {
  constructor(minCorner = [-46, -.5, -46], maxCorner = [46, 17, 46], cellSize = .36) {
    this.min = minCorner;
    this.max = maxCorner;
    this.cell = cellSize;
    this.nx = Math.ceil((maxCorner[0] - minCorner[0]) / cellSize);
    this.ny = Math.ceil((maxCorner[1] - minCorner[1]) / cellSize);
    this.nz = Math.ceil((maxCorner[2] - minCorner[2]) / cellSize);
    this.inv = 1 / cellSize;
    this.grid = new Uint8Array(this.nx * this.ny * this.nz);
  }
  nx;
  ny;
  nz;
  grid;
  inv;
  lamps = [];
  ring = Array.from({
    length: sampleCacheSize
  }, () => ({
    x: 1e9,
    y: 0,
    z: 0,
    nx: 0,
    ny: 0,
    nz: 0,
    ao: 1,
    n: 0,
    l: new Float32Array(maxSampleLights * 6)
  }));
  hit(pointX, pointY, pointZ) {
    if (pointY < .02) {
      return 1;
    }
    const cellX = (pointX - this.min[0]) * this.inv | 0;
    const cellY = (pointY - this.min[1]) * this.inv | 0;
    const cellZ = (pointZ - this.min[2]) * this.inv | 0;
    if (cellX < 0 || cellY < 0 || cellZ < 0 || cellX >= this.nx || cellY >= this.ny || cellZ >= this.nz) {
      return 0;
    }
    return this.grid[cellX + this.nx * (cellZ + this.nz * cellY)];
  }
  addBox(minCorner, maxCorner) {
    const cellSize = this.cell;
    for (let index6 = minCorner[1]; index6 <= maxCorner[1]; index6 += cellSize) {
      for (let index7 = minCorner[2]; index7 <= maxCorner[2]; index7 += cellSize) {
        for (let index8 = minCorner[0]; index8 <= maxCorner[0]; index8 += cellSize) {
          this.mark(index8, index6, index7);
        }
      }
    }
  }
  mark(pointX, pointY, pointZ) {
    const cellX = Math.floor((pointX - this.min[0]) * this.inv);
    const cellY = Math.floor((pointY - this.min[1]) * this.inv);
    const cellZ = Math.floor((pointZ - this.min[2]) * this.inv);
    if (!(cellX < 0 || cellY < 0 || cellZ < 0 || cellX >= this.nx || cellY >= this.ny || cellZ >= this.nz)) {
      this.grid[cellX + this.nx * (cellZ + this.nz * cellY)] = 1;
    }
  }
  addTriangles(positions, indices, indexCount) {
    const samplesPerUnit = this.inv / .8;
    for (let index6 = 0; index6 < indexCount; index6 += 3) {
      const value4 = indices[index6] * 3;
      const value5 = indices[index6 + 1] * 3;
      const value6 = indices[index6 + 2] * 3;
      const position = positions[value4];
      const position2 = positions[value4 + 1];
      const position3 = positions[value4 + 2];
      const value7 = positions[value5] - position;
      const value8 = positions[value5 + 1] - position2;
      const value9 = positions[value5 + 2] - position3;
      const value10 = positions[value6] - position;
      const value11 = positions[value6 + 1] - position2;
      const value12 = positions[value6 + 2] - position3;
      const magnitude2 = Math.sqrt(value7 * value7 + value8 * value8 + value9 * value9);
      const magnitude3 = Math.sqrt(value10 * value10 + value11 * value11 + value12 * value12);
      if (magnitude2 < .12 && magnitude3 < .12) {
        this.mark(position, position2, position3);
        continue;
      }
      const value13 = Math.min(400, Math.ceil(magnitude2 * samplesPerUnit)) || 1;
      const value14 = Math.min(400, Math.ceil(magnitude3 * samplesPerUnit)) || 1;
      for (let index7 = 0; index7 <= value13; index7++) {
        const ratio = index7 / value13;
        for (let index8 = 0; index8 <= value14; index8++) {
          const ratio2 = index8 / value14;
          if (ratio + ratio2 > 1.0001) {
            break;
          }
          this.mark(position + value7 * ratio + value10 * ratio2, position2 + value8 * ratio + value11 * ratio2, position3 + value9 * ratio + value12 * ratio2);
        }
      }
    }
  }
  setLamps(lampSpecs) {
    this.lamps = [];
    for (const lampSpec of lampSpecs) {
      const color = newColor(lampSpec.color).multiplyScalar(lampSpec.power);
      const value4 = lampSpec.dir ?? [0, 0, 0];
      const value5 = Math.hypot(value4[0], value4[1], value4[2]) || 1;
      const cosine = Math.cos((lampSpec.angle ?? 60) * Math.PI / 180);
      const value6 = cosine + (1 - cosine) * (lampSpec.soft ?? .6);
      this.lamps.push({
        x: lampSpec.at[0],
        y: lampSpec.at[1],
        z: lampSpec.at[2],
        r: color.r,
        g: color.g,
        b: color.b,
        range: lampSpec.range,
        dx: value4[0] / value5,
        dy: value4[1] / value5,
        dz: value4[2] / value5,
        c0: lampSpec.dir ? cosine : -3,
        c1: lampSpec.dir ? value6 : -2,
        shadow: true
      });
      const value7 = lampSpec.bounce ?? .22;
      if (value7 > 0 && (!lampSpec.dir || lampSpec.dir[1] < -.2)) {
        const value8 = lampSpec.dir ? lampSpec.at[0] + value4[0] / Math.max(.2, -value4[1]) * lampSpec.at[1] : lampSpec.at[0];
        const value9 = lampSpec.dir ? lampSpec.at[2] + value4[2] / Math.max(.2, -value4[1]) * lampSpec.at[1] : lampSpec.at[2];
        const ratio = value7 / (1 + lampSpec.at[1] * .35);
        this.lamps.push({
          x: value8,
          y: .35,
          z: value9,
          r: color.r * ratio,
          g: color.g * ratio,
          b: color.b * ratio,
          range: Math.min(9, lampSpec.range * .8),
          dx: 0,
          dy: 0,
          dz: 0,
          c0: -3,
          c1: -2,
          shadow: false
        });
      }
    }
  }
  ao(x, y, z, nx, ny, nz) {
    let tangentX = -nz;
    let tangentY = 0;
    let tangentZ = nx;
    const tangentLength = Math.hypot(tangentX, tangentZ);
    if (tangentLength < .05) {
      tangentX = 1;
      tangentY = 0;
      tangentZ = 0;
    } else {
      tangentX /= tangentLength;
      tangentZ /= tangentLength;
    }
    const bitangentX = ny * tangentZ - nz * tangentY;
    const bitangentY = nz * tangentX - nx * tangentZ;
    const bitangentZ = nx * tangentY - ny * tangentX;
    const normalOffset = this.cell * .75;
    const originX = x + nx * normalOffset;
    const originY = y + ny * normalOffset;
    const originZ = z + nz * normalOffset;
    let occlusion = 0;
    for (let index6 = 0; index6 < occlusionRayCount; index6++) {
      const occlusionDirection = occlusionDirections[index6 * 3];
      const occlusionDirection2 = occlusionDirections[index6 * 3 + 1];
      const occlusionDirection3 = occlusionDirections[index6 * 3 + 2];
      const value4 = tangentX * occlusionDirection + bitangentX * occlusionDirection2 + nx * occlusionDirection3;
      const value5 = tangentY * occlusionDirection + bitangentY * occlusionDirection2 + ny * occlusionDirection3;
      const value6 = tangentZ * occlusionDirection + bitangentZ * occlusionDirection2 + nz * occlusionDirection3;
      for (let index7 = 0; index7 < occlusionDistances.length; index7++) {
        const occlusionDistance = occlusionDistances[index7];
        if (this.hit(originX + value4 * occlusionDistance, originY + value5 * occlusionDistance, originZ + value6 * occlusionDistance)) {
          occlusion += 1 - index7 * .19;
          break;
        }
      }
    }
    return 1 - occlusion / occlusionRayCount;
  }
  open(x, y, z, point, distance) {
    const stepLength = this.cell * 1.15;
    const stepCount = Math.floor((distance - .7) / stepLength);
    if (stepCount < 1) {
      return 1;
    }
    const stepX = (point.x - x) / distance * stepLength;
    const stepY = (point.y - y) / distance * stepLength;
    const stepZ = (point.z - z) / distance * stepLength;
    let hits = 0;
    for (let index6 = 1; index6 <= stepCount; index6++) {
      if (this.hit(x + stepX * index6, y + stepY * index6, z + stepZ * index6) && ++hits > 1) {
        return 0;
      }
    }
    if (hits) {
      return .4;
    }
    return 1;
  }
  light(x, y, z, nx, ny, nz, isGround, occlusionStrength, lampOffset = 0) {
    const normalOffset = isGround ? 0 : this.cell * .9;
    const originX = x + nx * normalOffset;
    const originY = Math.max(.05, y + ny * normalOffset);
    const originZ = z + nz * normalOffset;
    let red = 0;
    let green = 0;
    let blue = 0;
    for (const lamp of this.lamps) {
      const value4 = lamp.x - x;
      const value5 = lamp.y - y;
      const value6 = lamp.z - z;
      const value7 = value4 * value4 + value5 * value5 + value6 * value6;
      if (value7 > lamp.range * lamp.range) {
        continue;
      }
      const value8 = Math.sqrt(value7) || 1e-4;
      let result = isGround ? .6 : ((value4 * nx + value5 * ny + value6 * nz) / value8 + .18) / 1.18;
      if (result <= 0) {
        continue;
      }
      const ratio = value8 / lamp.range;
      const value9 = 1 - ratio * ratio * ratio * ratio;
      result *= value9 * value9 / (1 + value7);
      if (lamp.c0 > -2.5) {
        const ratio2 = -(value4 * lamp.dx + value5 * lamp.dy + value6 * lamp.dz) / value8;
        if (ratio2 <= lamp.c0) {
          continue;
        }
        const minValue = Math.min(1, (ratio2 - lamp.c0) / (lamp.c1 - lamp.c0));
        result *= minValue * minValue * (3 - 2 * minValue);
      }
      if (!(result * (lamp.r + lamp.g + lamp.b) < .004 || lamp.shadow && (result *= this.open(originX, originY, originZ, lamp, Math.hypot(lamp.x - originX, lamp.y - originY, lamp.z - originZ)), result <= 0))) {
        red += lamp.r * result;
        green += lamp.g * result;
        blue += lamp.b * result;
      }
    }
    occlusionStrength[lampOffset] += red;
    occlusionStrength[lampOffset + 1] += green;
    occlusionStrength[lampOffset + 2] += blue;
  }
  sample(sampleRecord, pointX, pointY, pointZ, normalX, normalY, normalZ) {
    sampleRecord.x = pointX;
    sampleRecord.y = pointY;
    sampleRecord.z = pointZ;
    sampleRecord.nx = normalX;
    sampleRecord.ny = normalY;
    sampleRecord.nz = normalZ;
    sampleRecord.n = 0;
    const normalOffset = this.cell * .9;
    const originX = pointX + normalX * normalOffset;
    const originY = Math.max(.05, pointY + normalY * normalOffset);
    const originZ = pointZ + normalZ * normalOffset;
    for (const lamp of this.lamps) {
      const value4 = lamp.x - pointX;
      const value5 = lamp.y - pointY;
      const value6 = lamp.z - pointZ;
      const value7 = value4 * value4 + value5 * value5 + value6 * value6;
      if (value7 > lamp.range * lamp.range) {
        continue;
      }
      const value8 = Math.sqrt(value7) || 1e-4;
      if ((value4 * normalX + value5 * normalY + value6 * normalZ) / value8 < -.4) {
        continue;
      }
      const ratio = value8 / lamp.range;
      const value9 = 1 - ratio * ratio * ratio * ratio;
      let ratio2 = value9 * value9 / (1 + value7);
      if (lamp.c0 > -2.5) {
        const ratio3 = -(value4 * lamp.dx + value5 * lamp.dy + value6 * lamp.dz) / value8;
        if (ratio3 <= lamp.c0) {
          continue;
        }
        const minValue = Math.min(1, (ratio3 - lamp.c0) / (lamp.c1 - lamp.c0));
        ratio2 *= minValue * minValue * (3 - 2 * minValue);
      }
      if (ratio2 * (lamp.r + lamp.g + lamp.b) < .004 || lamp.shadow && (ratio2 *= this.open(originX, originY, originZ, lamp, Math.hypot(lamp.x - originX, lamp.y - originY, lamp.z - originZ)), ratio2 <= 0)) {
        continue;
      }
      if (sampleRecord.n === maxSampleLights) {
        break;
      }
      const value10 = sampleRecord.n++ * 6;
      sampleRecord.l[value10] = value4 / value8;
      sampleRecord.l[value10 + 1] = value5 / value8;
      sampleRecord.l[value10 + 2] = value6 / value8;
      sampleRecord.l[value10 + 3] = lamp.r * ratio2;
      sampleRecord.l[value10 + 4] = lamp.g * ratio2;
      sampleRecord.l[value10 + 5] = lamp.b * ratio2;
    }
    sampleRecord.ao = this.ao(pointX, pointY, pointZ, normalX, normalY, normalZ);
  }
  vertices(positions, normals, vertexCount, aoStrength) {
    const lampBytes = new Uint8Array(vertexCount * 4);
    const sampleRing = this.ring;
    const encodingScale = 255 / Math.sqrt(bakedLightRange);
    let nextSlot = 0;
    let sampleRecord = sampleRing[0];
    for (const item of sampleRing) {
      item.x = 1e9;
    }
    for (let index6 = 0, index7 = 0, index8 = 0; index6 < vertexCount; index6++, index7 += 3, index8 += 4) {
      const position = positions[index7];
      const position2 = positions[index7 + 1];
      const position3 = positions[index7 + 2];
      const normal = normals[index7];
      const normal2 = normals[index7 + 1];
      const normal3 = normals[index7 + 2];
      let enabled = false;
      for (let index9 = 0; index9 < sampleCacheSize; index9++) {
        sampleRecord = sampleRing[index9];
        const value4 = position - sampleRecord.x;
        const value5 = position2 - sampleRecord.y;
        const value6 = position3 - sampleRecord.z;
        if (value4 * value4 + value5 * value5 + value6 * value6 < sampleRadiusSquared && normal * sampleRecord.nx + normal2 * sampleRecord.ny + normal3 * sampleRecord.nz > .6) {
          enabled = true;
          break;
        }
      }
      if (!enabled) {
        sampleRecord = sampleRing[nextSlot];
        nextSlot = (nextSlot + 1) % sampleCacheSize;
        this.sample(sampleRecord, position, position2, position3, normal, normal2, normal3);
      }
      let result = 0;
      let result2 = 0;
      let result3 = 0;
      const value7 = sampleRecord.l;
      for (let index10 = 0, index11 = sampleRecord.n * 6; index10 < index11; index10 += 6) {
        const ratio = (value7[index10] * normal + value7[index10 + 1] * normal2 + value7[index10 + 2] * normal3 + .18) / 1.18;
        if (ratio > 0) {
          result += value7[index10 + 3] * ratio;
          result2 += value7[index10 + 4] * ratio;
          result3 += value7[index10 + 5] * ratio;
        }
      }
      lampBytes[index8] = Math.min(255, Math.sqrt(result) * encodingScale + .5);
      lampBytes[index8 + 1] = Math.min(255, Math.sqrt(result2) * encodingScale + .5);
      lampBytes[index8 + 2] = Math.min(255, Math.sqrt(result3) * encodingScale + .5);
      lampBytes[index8 + 3] = Math.max(0, Math.min(255, (1 - (1 - sampleRecord.ao) * aoStrength) * 255));
    }
    return lampBytes;
  }
  floor(minX, minZ, maxX, maxZ, width, height, aoStrength) {
    const samples = new Float32Array(width * height * 4);
    const rgb = [0, 0, 0];
    for (let index6 = 0; index6 < height; index6++) {
      for (let index7 = 0; index7 < width; index7++) {
        const value4 = minX + (index7 + .5) / width * (maxX - minX);
        const value5 = minZ + (index6 + .5) / height * (maxZ - minZ);
        rgb[0] = rgb[1] = rgb[2] = 0;
        this.light(value4, .03, value5, 0, 1, 0, false, rgb);
        const value6 = (index7 + index6 * width) * 4;
        samples[value6] = rgb[0];
        samples[value6 + 1] = rgb[1];
        samples[value6 + 2] = rgb[2];
        samples[value6 + 3] = 1 - (1 - this.ao(value4, .03, value5, 0, 1, 0)) * aoStrength;
      }
    }
    const blurScratch = new Float32Array(samples.length);
    for (let index8 = 0; index8 < 2; index8++) {
      for (const [item, item2, item3, item4] of [[samples, blurScratch, 1, 0], [blurScratch, samples, 0, 1]]) {
        for (let index9 = 0; index9 < height; index9++) {
          for (let index10 = 0; index10 < width; index10++) {
            for (let index11 = 0; index11 < 4; index11++) {
              const value7 = item[(Math.max(0, index10 - item3) + Math.max(0, index9 - item4) * width) * 4 + index11];
              const value8 = item[(Math.min(width - 1, index10 + item3) + Math.min(height - 1, index9 + item4) * width) * 4 + index11];
              item2[(index10 + index9 * width) * 4 + index11] = item[(index10 + index9 * width) * 4 + index11] * .5 + (value7 + value8) * .25;
            }
          }
        }
      }
    }
    const lampBytes = new Uint8Array(width * height * 4);
    for (let index12 = 0; index12 < samples.length; index12 += 4) {
      for (let index13 = 0; index13 < 3; index13++) {
        lampBytes[index12 + index13] = Math.min(255, Math.sqrt(samples[index12 + index13] / bakedLightRange) * 255 + .5);
      }
      lampBytes[index12 + 3] = Math.max(0, Math.min(255, samples[index12 + 3] * 255));
    }
    return lampBytes;
  }
}
const materialChannels = [[["roughness", 0], ["metalness", 0], ["uPaint", 0], ["uPaintScale", 0]], [["uPatS", 0], ["uPatS", 1], ["uPatK", 0], ["uPatK", 1]], [["uPatC", 0], ["uPatC", 1], ["uPatC", 2], ["uPatK", 2]], [["uThru", 0], ["uThru", 1], ["uWet", 0], ["uBackP", 0]]];
const materialVaryings = {
  uPaint: "vKind0.z",
  uPaintScale: "vKind0.w",
  uPatS: "vKind1.xy",
  uPatK: "vec3( vKind1.zw, vKind2.w )",
  uPatC: "vKind2.xyz",
  uThru: "vKind3.xy",
  uWet: "vKind3.z",
  uBackP: "vKind3.w"
};
const blendableUniforms = new Set(materialChannels.flat().map(([item]) => item));
const uniformComponents = value => typeof value == "number" ? [value] : value && typeof value.toArray == "function" ? value.toArray() : null;
const equalUniform = (left, right) => {
  if (left === right) {
    return true;
  }
  const values = uniformComponents(left);
  const values2 = uniformComponents(right);
  return !!values && !!values2 && values.length === values2.length && values.every((item, index) => item === values2[index]);
};
function describeMaterial(material, cache) {
  const material2 = material;
  if (!material2.isMeshStandardMaterial || !material2.userData.kit || material2.transparent || material2.alphaTest > 0 || !material2.visible) {
    return null;
  }
  for (const item of Object.values(material2)) {
    if (item?.isTexture) {
      return null;
    }
  }
  const standard = ShaderLib.standard;
  const sh = {
    uniforms: {},
    vertexShader: standard.vertexShader,
    fragmentShader: standard.fragmentShader,
    defines: material2.defines
  };
  material2.onBeforeCompile(sh, cache);
  const items = [material2.side, material2.shadowSide, material2.color.getHex(), material2.emissive.getHex(), material2.emissiveIntensity, material2.opacity, material2.envMapIntensity, material2.vertexColors, material2.flatShading, material2.fog, material2.depthWrite, material2.depthTest, material2.polygonOffset, material2.blending, material2.alphaToCoverage, JSON.stringify(material2.defines)];
  return {
    m: material2,
    sh,
    key: [material.customProgramCacheKey(), sh.vertexShader, sh.fragmentShader, ...items].join(`
`)
  };
}
function differingUniforms(first, second) {
  const items = [];
  for (const item of ["roughness", "metalness"]) {
    if (first.m[item] !== second.m[item]) {
      items.push(item);
    }
  }
  for (const [item2, item3] of Object.entries(first.sh.uniforms)) {
    if (!equalUniform(item3.value, second.sh.uniforms[item2]?.value)) {
      if (!blendableUniforms.has(item2)) {
        return null;
      }
      items.push(item2);
    }
  }
  return items;
}
// Clone the first compatible surface and pack selected vec4 groups into a padded uKinds table so each vertex can select its material parameters by aKind.
function combineMaterials(materials, uniforms) {
  const sourceMaterial = materials[0].m;
  const sourceUserData = sourceMaterial.userData;
  sourceMaterial.userData = {};
  const material = sourceMaterial.clone();
  sourceMaterial.userData = sourceUserData;
  material.userData = {
    ...sourceUserData,
    kinds: materials.length
  };
  material.defines = {
    ...sourceMaterial.defines
  };
  material.onBeforeCompile = sourceMaterial.onBeforeCompile;
  material.customProgramCacheKey = sourceMaterial.customProgramCacheKey;
  const readComponent = (x, y, z) => y === "roughness" || y === "metalness" ? x.m[y] : uniformComponents(x.sh.uniforms[y]?.value)?.[z] ?? 0;
  const groupsPerKind = uniforms.length;
  const kindCapacity = [2, 4, 8, 12, 16, 24, 32].find(item => item >= materials.length) ?? materials.length;
  const kindsUniform = {
    value: new Float32Array(kindCapacity * groupsPerKind * 4)
  };
  materials.forEach((item, index) => uniforms.forEach((item2, index2) => materialChannels[item2].forEach(([item3, item4], index3) => {
    kindsUniform.value[(index * groupsPerKind + index2) * 4 + index3] = readComponent(item, item3, item4);
  })));
  const varyingDeclarations = uniforms.map(item => `flat varying vec4 vKind${item};`).join(" ");
  return modifyShader(material, `kinds:${uniforms.join("")}:${kindCapacity}`, material2 => {
    material2.uniforms.uKinds = kindsUniform;
    material2.vertexShader = material2.vertexShader.replace("void main() {", `attribute float aKind; uniform vec4 uKinds[ ${kindCapacity * groupsPerKind} ]; ${varyingDeclarations}
      void main() { int kKind = int( aKind + 0.5 ) * ${groupsPerKind}; ${uniforms.map((item, index) => `vKind${item} = uKinds[ kKind + ${index} ];`).join(" ")}`);
    material2.fragmentShader = material2.fragmentShader.replace("void main() {", `${varyingDeclarations}
${Object.entries(materialVaryings).filter(([, item]) => [...item.matchAll(/vKind(\d)/g)].every(item2 => uniforms.includes(Number(item2[1])))).map(([item, item2]) => `#define ${item} ${item2}`).join(`
`)}
void main() {`).replace("#include <roughnessmap_fragment>", "float roughnessFactor = vKind0.x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vKind0.y;");
  });
}
// Group nonempty, non-glow layers across builders by compatible shaders and state, reusing identical materials or assigning kind indices for differences the shader can pack.
function batchMaterials(builders, scene) {
  const layers = [];
  const inspectedMaterials = new Map();
  const groupsByShaderKey = new Map();
  for (const builder of builders) {
    for (const item of builder.layers.values()) {
      if (item.triangleCount && !item.o.glow) {
        layers.push(item);
      }
    }
  }
  for (const layer of layers) {
    if (inspectedMaterials.has(layer.material)) {
      continue;
    }
    const value = describeMaterial(layer.material, scene);
    inspectedMaterials.set(layer.material, value);
    if (!value) {
      continue;
    }
    const items = groupsByShaderKey.get(value.key) ?? [];
    if (!items.length) {
      groupsByShaderKey.set(value.key, items);
    }
    const items2 = items.find(item3 => differingUniforms(item3[0], value));
    if (items2) {
      items2.push(value);
    } else {
      items.push([value]);
    }
  }
  const replacementByMaterial = new Map();
  for (const item2 of [...groupsByShaderKey.values()].flat()) {
    if (item2.length < 2) {
      continue;
    }
    const items3 = [];
    const items4 = item2.map(item3 => {
      const index = items3.findIndex(item4 => !differingUniforms(item4, item3).length);
      if (index < 0) {
        return items3.push(item3) - 1;
      }
      return index;
    });
    const seen = new Set(items3.flatMap(value4 => differingUniforms(items3[0], value4)));
    const items5 = materialChannels.flatMap((first, second) => first.some(([item3]) => seen.has(item3)) ? [second] : []);
    if (items5.includes(1) !== items5.includes(2)) {
      items5.push(items5.includes(1) ? 2 : 1);
      items5.sort();
    }
    const value2 = items3.length > 1 ? combineMaterials(items3, items5.includes(0) ? items5 : [0, ...items5]) : items3[0].m;
    item2.forEach((item3, index) => replacementByMaterial.set(item3.m, {
      m: value2,
      kind: items4[index]
    }));
  }
  for (const layer2 of layers) {
    const value3 = replacementByMaterial.get(layer2.material);
    if (value3) {
      layer2.material = value3.m;
      layer2.kind = value3.kind;
    }
  }
}
class FloatStream {
  a = new Float32Array(3072);
  n = 0;
  room(additional) {
    if (this.n + additional <= this.a.length) {
      return;
    }
    const float32Array = new Float32Array(Math.max(this.a.length * 2, this.n + additional));
    float32Array.set(this.a.subarray(0, this.n));
    this.a = float32Array;
  }
}
const origin3 = [0, 0, 0];
const tempTransform = new Matrix4();
const tempQuaternion = new Quaternion();
const tempRotation = new Euler();
const vertexScratch = new Vector3();
const normalScratch = new Vector3();
const normalTransform = new Matrix3();
const tintScratch = new Color();
const accentScratch = new Color();
// Compose translation, YXZ rotation in radians with extra yaw added to Y, and scalar or per-axis scale into the supplied or newly allocated matrix.
function placementMatrix(transform, target = new Matrix4()) {
  const rotation = transform.rot;
  tempRotation.set(rotation ? rotation[0] : 0, (rotation ? rotation[1] : 0) + (transform.ry ?? 0), rotation ? rotation[2] : 0, "YXZ");
  const scale = transform.scale ?? 1;
  const position = transform.at ?? origin3;
  vertexScratch.set(position[0], position[1], position[2]);
  if (typeof scale == "number") {
    normalScratch.set(scale, scale, scale);
  } else {
    normalScratch.set(scale[0], scale[1], scale[2]);
  }
  return target.compose(vertexScratch, tempQuaternion.setFromEuler(tempRotation), normalScratch);
}
const backSector = 5;
const sectorOrder = [4, 3, 1, 0, backSector, 2];
const shadowLayer = 7;
const sectorFor = (x, z) => z < -13.2 ? backSector : z > 14.6 ? 4 : z > 8 ? 3 : x < -13 ? 1 : x > 13 ? 2 : 0;
// Append transformed primitives with seeded tint and optional vertex channels, reverse winding for reflected transforms and coalesce consecutive index runs by spatial sector.
class GeometryLayer {
  constructor(builder, name, material, options) {
    this.b = builder;
    this.name = name;
    this.material = material;
    this.o = options;
    this.uvs = options.uv ? new FloatStream() : null;
    this.fx = options.glow ? new FloatStream() : null;
    this.sway = options.sway ? new FloatStream() : null;
  }
  pos = new FloatStream();
  nrm = new FloatStream();
  col = new FloatStream();
  uvs;
  fx;
  sway;
  meshes = [];
  idx = new Uint32Array(6144);
  ni = 0;
  runs = [];
  m = new Matrix4();
  flip = false;
  v0 = 0;
  i0 = 0;
  y0 = 0;
  yk = 0;
  foot = 0;
  grad = false;
  f = [0, 0, .04, 0];
  sw;
  kind = 0;
  get vertexCount() {
    return this.pos.n / 3;
  }
  get triangleCount() {
    return this.ni / 3;
  }
  begin(options, minY = 0, maxY = 1) {
    this.m.multiplyMatrices(this.b.matrix, placementMatrix(options, tempTransform));
    this.flip = this.m.determinant() < 0;
    normalTransform.getNormalMatrix(this.m);
    tintScratch.set(options.color ?? "#ffffff");
    if (options.jitter) {
      tintScratch.multiplyScalar(1 + (this.b.rng.next() * 2 - 1) * options.jitter);
    }
    this.grad = options.top !== undefined;
    if (this.grad) {
      accentScratch.set(options.top);
    }
    this.y0 = minY;
    this.yk = maxY > minY ? 1 / (maxY - minY) : 0;
    this.foot = options.foot ?? 0;
    if (this.fx) {
      this.f[0] = glowModes[options.fx ?? "steady"];
      this.f[1] = options.phase ?? this.b.rng.next();
      this.f[2] = options.survives ?? .04;
      this.f[3] = options.team ?? 0;
    }
    this.sw = options.sway;
    this.v0 = this.vertexCount;
    this.i0 = this.ni;
  }
  v(x, y, z, nx, ny, nz, u = 0, v = 0, shade = 1) {
    const {
      pos: positions,
      nrm: normals,
      col: colors
    } = this;
    positions.room(3);
    normals.room(3);
    colors.room(3);
    const matrixElements = this.m.elements;
    const normalElements = normalTransform.elements;
    const offset = positions.n;
    positions.a[offset] = matrixElements[0] * x + matrixElements[4] * y + matrixElements[8] * z + matrixElements[12];
    positions.a[offset + 1] = matrixElements[1] * x + matrixElements[5] * y + matrixElements[9] * z + matrixElements[13];
    positions.a[offset + 2] = matrixElements[2] * x + matrixElements[6] * y + matrixElements[10] * z + matrixElements[14];
    const transformedNormalX = normalElements[0] * nx + normalElements[3] * ny + normalElements[6] * nz;
    const transformedNormalY = normalElements[1] * nx + normalElements[4] * ny + normalElements[7] * nz;
    const transformedNormalZ = normalElements[2] * nx + normalElements[5] * ny + normalElements[8] * nz;
    const inverseLength = 1 / (Math.sqrt(transformedNormalX * transformedNormalX + transformedNormalY * transformedNormalY + transformedNormalZ * transformedNormalZ) || 1);
    normals.a[offset] = transformedNormalX * inverseLength;
    normals.a[offset + 1] = transformedNormalY * inverseLength;
    normals.a[offset + 2] = transformedNormalZ * inverseLength;
    const heightFraction = this.yk ? Math.max(0, Math.min(1, (y - this.y0) * this.yk)) : 1;
    let intensity = shade;
    if (this.foot) {
      intensity *= 1 - this.foot * (1 - Math.min(1, heightFraction * 2.2)) ** 1.5;
    }
    const gradientWeight = this.grad ? heightFraction : 0;
    colors.a[offset] = (tintScratch.r + (accentScratch.r - tintScratch.r) * gradientWeight) * intensity;
    colors.a[offset + 1] = (tintScratch.g + (accentScratch.g - tintScratch.g) * gradientWeight) * intensity;
    colors.a[offset + 2] = (tintScratch.b + (accentScratch.b - tintScratch.b) * gradientWeight) * intensity;
    positions.n = normals.n = colors.n = offset + 3;
    if (this.uvs) {
      this.uvs.room(2);
      this.uvs.a[this.uvs.n++] = u;
      this.uvs.a[this.uvs.n++] = v;
    }
    if (this.fx) {
      this.fx.room(4);
      this.fx.a.set(this.f, this.fx.n);
      this.fx.n += 4;
    }
    if (this.sway) {
      this.sway.room(1);
      this.sway.a[this.sway.n++] = typeof this.sw == "function" ? this.sw(x, y, z) : this.sw ?? 0;
    }
    return offset / 3;
  }
  setPhase(phase) {
    this.f[1] = phase;
  }
  tint(color, intensity = 1) {
    tintScratch.set(color).multiplyScalar(intensity);
  }
  tri(first, second, third) {
    if (this.ni + 3 > this.idx.length) {
      const idx = new Uint32Array(this.idx.length * 2);
      idx.set(this.idx);
      this.idx = idx;
    }
    this.idx[this.ni++] = first;
    this.idx[this.ni++] = this.flip ? third : second;
    this.idx[this.ni++] = this.flip ? second : third;
  }
  quad(first, second, third, fourth) {
    this.tri(first, second, third);
    this.tri(first, third, fourth);
  }
  end() {
    const addedVertices = this.vertexCount - this.v0;
    if (!addedVertices) {
      return this;
    }
    const positions = this.pos.a;
    let sumX = 0;
    let sumZ = 0;
    for (let index6 = this.v0 * 3, index7 = index6 + addedVertices * 3; index6 < index7; index6 += 3) {
      sumX += positions[index6];
      sumZ += positions[index6 + 2];
    }
    const sector = sectorFor(sumX / addedVertices, sumZ / addedVertices);
    const previousRun = this.runs[this.runs.length - 1];
    if (previousRun && previousRun.sector === sector && previousRun.start + previousRun.count === this.i0) {
      previousRun.count = this.ni - previousRun.start;
      previousRun.v1 = this.v0 + addedVertices;
    } else {
      this.runs.push({
        start: this.i0,
        count: this.ni - this.i0,
        sector,
        v0: this.v0,
        v1: this.v0 + addedVertices
      });
    }
    return this;
  }
  box(width, height, depth, options = {}) {
    const halfSize = [width / 2, height / 2, depth / 2];
    const bevel = Math.min(options.bevel ?? 0, halfSize[0] * .98, halfSize[1] * .98, halfSize[2] * .98);
    const segmentLength = options.seg ?? this.o.seg ?? 1.5;
    const skipFaces = options.skip ?? "";
    this.begin(options, -halfSize[1], halfSize[1]);
    const segments = [0, 1, 2].map(item2 => Math.max(1, Math.round(2 * halfSize[item2] / segmentLength)));
    const position = [0, 0, 0];
    const normal = [0, 0, 0];
    for (let index6 = 0; index6 < 3; index6++) {
      for (const item of [1, -1]) {
        if (skipFaces.includes((item > 0 ? "+" : "-") + "xyz"[index6])) {
          continue;
        }
        const value4 = (index6 + 1) % 3;
        const value5 = (index6 + 2) % 3;
        const segment = segments[value4];
        const segment2 = segments[value5];
        const value6 = halfSize[value4] - bevel;
        const value7 = halfSize[value5] - bevel;
        normal[0] = normal[1] = normal[2] = 0;
        normal[index6] = item;
        const vertexCount = this.vertexCount;
        for (let index7 = 0; index7 <= segment2; index7++) {
          for (let index8 = 0; index8 <= segment; index8++) {
            position[index6] = item * halfSize[index6];
            position[value4] = -value6 + 2 * value6 * index8 / segment;
            position[value5] = -value7 + 2 * value7 * index7 / segment2;
            const value8 = index6 === 1 ? position[0] : index6 === 0 ? -position[2] * item : position[0] * item;
            const value9 = index6 === 1 ? -position[2] * item : position[1];
            this.v(position[0], position[1], position[2], normal[0], normal[1], normal[2], value8, value9);
          }
        }
        for (let index9 = 0; index9 < segment2; index9++) {
          for (let index10 = 0; index10 < segment; index10++) {
            const value10 = vertexCount + index10 + index9 * (segment + 1);
            if (item > 0) {
              this.quad(value10, value10 + 1, value10 + segment + 2, value10 + segment + 1);
            } else {
              this.quad(value10, value10 + segment + 1, value10 + segment + 2, value10 + 1);
            }
          }
        }
      }
    }
    if (bevel > 0) {
      this.chamfers(halfSize, bevel, segments);
    }
    return this.end();
  }
  chamfers(halfSize, bevel, segments) {
    const position = [0, 0, 0];
    const firstNormal = [0, 0, 0];
    const secondNormal = [0, 0, 0];
    for (let index6 = 0; index6 < 3; index6++) {
      const value4 = (index6 + 1) % 3;
      const value5 = (index6 + 2) % 3;
      const value6 = halfSize[index6] - bevel;
      const segment = segments[index6];
      for (const item of [1, -1]) {
        for (const item2 of [1, -1]) {
          firstNormal[0] = firstNormal[1] = firstNormal[2] = secondNormal[0] = secondNormal[1] = secondNormal[2] = 0;
          firstNormal[value4] = item;
          secondNormal[value5] = item2;
          const vertexCount = this.vertexCount;
          for (let index7 = 0; index7 <= segment; index7++) {
            position[index6] = -value6 + 2 * value6 * index7 / segment;
            position[value4] = item * halfSize[value4];
            position[value5] = item2 * (halfSize[value5] - bevel);
            this.v(position[0], position[1], position[2], firstNormal[0], firstNormal[1], firstNormal[2], position[index6], position[value5]);
            position[value4] = item * (halfSize[value4] - bevel);
            position[value5] = item2 * halfSize[value5];
            this.v(position[0], position[1], position[2], secondNormal[0], secondNormal[1], secondNormal[2], position[index6], position[value4]);
          }
          for (let index8 = 0; index8 < segment; index8++) {
            const value7 = vertexCount + index8 * 2;
            if (item * item2 > 0) {
              this.quad(value7, value7 + 1, value7 + 3, value7 + 2);
            } else {
              this.quad(value7, value7 + 2, value7 + 3, value7 + 1);
            }
          }
        }
      }
    }
    for (const item3 of [1, -1]) {
      for (const item4 of [1, -1]) {
        for (const item5 of [1, -1]) {
          const value8 = item3 * halfSize[0];
          const value9 = item4 * halfSize[1];
          const value10 = item5 * halfSize[2];
          const value11 = this.v(value8, value9 - item4 * bevel, value10 - item5 * bevel, item3, 0, 0);
          const value12 = this.v(value8 - item3 * bevel, value9, value10 - item5 * bevel, 0, item4, 0);
          const value13 = this.v(value8 - item3 * bevel, value9 - item4 * bevel, value10, 0, 0, item5);
          if (item3 * item4 * item5 > 0) {
            this.tri(value11, value12, value13);
          } else {
            this.tri(value11, value13, value12);
          }
        }
      }
    }
  }
  beam(from, to, width, depth, options = {}) {
    const deltaX = to[0] - from[0];
    const deltaY = to[1] - from[1];
    const deltaZ = to[2] - from[2];
    const length = Math.hypot(deltaX, deltaY, deltaZ) || 1;
    return this.box(width, depth, length, {
      ...options,
      at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
      rot: [-Math.asin(deltaY / length), Math.atan2(deltaX, deltaZ), options.roll ?? 0]
    });
  }
  cyl(baseRadius, topRadius, height, options = {}) {
    const sides = options.sides ?? 14;
    const arc = options.arc ?? Math.PI * 2;
    const bevel = Math.min(options.bevel ?? 0, topRadius * .9, height * .45);
    const wallHeight = height - bevel;
    const rows = Math.max(1, Math.round(wallHeight / (options.seg ?? this.o.seg ?? 1.5)));
    this.begin(options, 0, height);
    const slope = (baseRadius - topRadius) / height;
    const normalLength = Math.hypot(1, slope);
    const firstVertex = this.vertexCount;
    for (let index6 = 0; index6 <= rows; index6++) {
      const ratio = index6 / rows;
      const value4 = baseRadius + (topRadius - baseRadius) * ratio;
      for (let index7 = 0; index7 <= sides; index7++) {
        const value5 = index7 / sides * arc;
        this.v(Math.sin(value5) * value4, wallHeight * ratio, Math.cos(value5) * value4, Math.sin(value5) / normalLength, slope / normalLength, Math.cos(value5) / normalLength, value5 * Math.max(baseRadius, topRadius), wallHeight * ratio);
      }
    }
    for (let index8 = 0; index8 < rows; index8++) {
      for (let index9 = 0; index9 < sides; index9++) {
        const value6 = firstVertex + index9 + index8 * (sides + 1);
        this.quad(value6, value6 + 1, value6 + sides + 2, value6 + sides + 1);
      }
    }
    if (bevel > 0) {
      const vertexCount = this.vertexCount;
      for (let index10 = 0; index10 <= sides; index10++) {
        const value7 = index10 / sides * arc;
        const sine = Math.sin(value7);
        const cosine = Math.cos(value7);
        this.v(sine * topRadius, wallHeight, cosine * topRadius, sine, .1, cosine);
        this.v(sine * (topRadius - bevel), height, cosine * (topRadius - bevel), 0, 1, 0);
      }
      for (let index11 = 0; index11 < sides; index11++) {
        this.quad(vertexCount + index11 * 2, vertexCount + index11 * 2 + 2, vertexCount + index11 * 2 + 3, vertexCount + index11 * 2 + 1);
      }
    }
    const capMode = options.cap ?? "both";
    if (capMode !== "none" && topRadius > 0) {
      this.fan(topRadius - bevel, height, 1, sides, arc);
    }
    if (capMode === "both" && baseRadius > 0) {
      this.fan(baseRadius, 0, -1, sides, arc);
    }
    return this.end();
  }
  fan(height, radius, normalY, sides, options) {
    const centerIndex = this.v(0, radius, 0, 0, normalY, 0);
    const rimStart = this.vertexCount;
    for (let index6 = 0; index6 <= sides; index6++) {
      const value4 = index6 / sides * options;
      this.v(Math.sin(value4) * height, radius, Math.cos(value4) * height, 0, normalY, 0, Math.sin(value4) * height, Math.cos(value4) * height);
    }
    for (let index7 = 0; index7 < sides; index7++) {
      if (normalY > 0) {
        this.tri(centerIndex, rimStart + index7, rimStart + index7 + 1);
      } else {
        this.tri(centerIndex, rimStart + index7 + 1, rimStart + index7);
      }
    }
  }
  disc(radius, options = {}) {
    this.begin(options);
    this.fan(radius, 0, 1, options.sides ?? 20, Math.PI * 2);
    return this.end();
  }
  pipe(from, to, radius, options = {}) {
    const endRadius = options.r1 ?? radius;
    return this.tube([from, to], radius === endRadius ? radius : value4 => radius + (endRadius - radius) * value4, options);
  }
  tube(points, radius, options = {}) {
    const pointCount = points.length;
    const sides = options.sides ?? 8;
    if (pointCount < 2) {
      return this;
    }
    const segmentLength = options.seg ?? this.o.seg ?? 1.5;
    const centers = [points[0]];
    const distances = [0];
    let pathLength = 0;
    let minY = points[0][1];
    let maxY = points[0][1];
    for (let index6 = 1; index6 < pointCount; index6++) {
      const point = points[index6 - 1];
      const point2 = points[index6];
      const distance = Math.hypot(point2[0] - point[0], point2[1] - point[1], point2[2] - point[2]);
      const maxValue = Math.max(1, Math.round(distance / segmentLength));
      for (let index7 = 1; index7 <= maxValue; index7++) {
        const ratio = index7 / maxValue;
        centers.push([point[0] + (point2[0] - point[0]) * ratio, point[1] + (point2[1] - point[1]) * ratio, point[2] + (point2[2] - point[2]) * ratio]);
        distances.push(pathLength + distance * ratio);
      }
      pathLength += distance;
      minY = Math.min(minY, point2[1]);
      maxY = Math.max(maxY, point2[1]);
    }
    this.begin(options, minY, maxY);
    const ringCount = centers.length;
    const up = new Vector3();
    const binormal = new Vector3();
    const tangent = new Vector3();
    const firstVertex = this.vertexCount;
    for (let index8 = 0; index8 < ringCount; index8++) {
      const center = centers[options.closed ? (index8 - 1 + ringCount) % ringCount : Math.max(0, index8 - 1)];
      const center2 = centers[options.closed ? (index8 + 1) % ringCount : Math.min(ringCount - 1, index8 + 1)];
      tangent.set(center2[0] - center[0], center2[1] - center[1], center2[2] - center[2]).normalize();
      if (index8 === 0) {
        up.set(0, 1, 0);
        if (Math.abs(tangent.y) > .98) {
          up.set(1, 0, 0);
        }
      }
      up.addScaledVector(tangent, -up.dot(tangent)).normalize();
      binormal.crossVectors(tangent, up);
      const value4 = typeof radius == "number" ? radius : radius(distances[index8] / (pathLength || 1));
      for (let index9 = 0; index9 <= sides; index9++) {
        const value5 = index9 / sides * Math.PI * 2;
        const cosine = Math.cos(value5);
        const sine = Math.sin(value5);
        const value6 = binormal.x * cosine + up.x * sine;
        const value7 = binormal.y * cosine + up.y * sine;
        const value8 = binormal.z * cosine + up.z * sine;
        this.v(centers[index8][0] + value6 * value4, centers[index8][1] + value7 * value4, centers[index8][2] + value8 * value4, value6, value7, value8, value5 * value4, distances[index8]);
      }
    }
    const spanCount = options.closed ? ringCount : ringCount - 1;
    for (let index10 = 0; index10 < spanCount; index10++) {
      for (let index11 = 0; index11 < sides; index11++) {
        const value9 = firstVertex + index10 * (sides + 1) + index11;
        const value10 = firstVertex + (index10 + 1) % ringCount * (sides + 1) + index11;
        this.quad(value9, value10, value10 + 1, value9 + 1);
      }
    }
    if (options.cap !== false && !options.closed) {
      for (const item of [0, 1]) {
        const value11 = item ? ringCount - 1 : 0;
        const center3 = centers[value11];
        const center4 = centers[item ? ringCount - 2 : 1];
        tangent.set(center3[0] - center4[0], center3[1] - center4[1], center3[2] - center4[2]).normalize();
        const value12 = this.v(center3[0], center3[1], center3[2], tangent.x, tangent.y, tangent.z);
        for (let index12 = 0; index12 < sides; index12++) {
          const value13 = firstVertex + value11 * (sides + 1) + index12;
          if (item) {
            this.tri(value12, value13 + 1, value13);
          } else {
            this.tri(value12, value13, value13 + 1);
          }
        }
      }
    }
    return this.end();
  }
  lathe(profile, options = {}) {
    const sides = options.sides ?? 16;
    const arc = options.arc ?? Math.PI * 2;
    const depthScale = options.squash ?? 1;
    const heights = profile.map(item5 => item5[1]);
    this.begin(options, Math.min(...heights), Math.max(...heights));
    for (const [item, item2, item3, item4] of outlineNormals(profile, false, 40)) {
      const vertexCount = this.vertexCount;
      for (let index6 = 0; index6 <= sides; index6++) {
        const value4 = index6 / sides * arc;
        const sine = Math.sin(value4);
        const cosine = Math.cos(value4);
        this.v(sine * item[0], item[1], cosine * item[0] * depthScale, sine * item3[0], item3[1], cosine * item3[0] / depthScale, value4 * item[0], item[1]);
        this.v(sine * item2[0], item2[1], cosine * item2[0] * depthScale, sine * item4[0], item4[1], cosine * item4[0] / depthScale, value4 * item2[0], item2[1]);
      }
      for (let index7 = 0; index7 < sides; index7++) {
        this.quad(vertexCount + index7 * 2, vertexCount + index7 * 2 + 2, vertexCount + index7 * 2 + 3, vertexCount + index7 * 2 + 1);
      }
    }
    return this.end();
  }
  sphere(radius, options = {}) {
    const sides = options.sides ?? 12;
    const rows = Math.max(4, Math.round(sides * .6));
    this.begin(options, -radius, radius);
    const firstVertex = this.vertexCount;
    for (let index6 = 0; index6 <= rows; index6++) {
      const value4 = -Math.PI / 2 + index6 / rows * Math.PI;
      const cosine = Math.cos(value4);
      const sine = Math.sin(value4);
      for (let index7 = 0; index7 <= sides; index7++) {
        const value5 = index7 / sides * Math.PI * 2;
        const value6 = Math.sin(value5) * cosine;
        const value7 = Math.cos(value5) * cosine;
        this.v(value6 * radius, sine * radius, value7 * radius, value6, sine, value7, value5 * radius, sine * radius);
      }
    }
    for (let index8 = 0; index8 < rows; index8++) {
      for (let index9 = 0; index9 < sides; index9++) {
        const value8 = firstVertex + index9 + index8 * (sides + 1);
        if (index8 < rows - 1) {
          this.tri(value8, value8 + sides + 2, value8 + sides + 1);
        }
        if (index8 > 0) {
          this.tri(value8, value8 + 1, value8 + sides + 2);
        }
      }
    }
    return this.end();
  }
  torus(radius, thickness, options = {}) {
    const ringSegments = options.sides ?? 32;
    const tubeSegments = options.tube ?? 8;
    const arc = options.arc ?? Math.PI * 2;
    this.begin(options, -thickness, thickness);
    const firstVertex = this.vertexCount;
    for (let index6 = 0; index6 <= ringSegments; index6++) {
      for (let index7 = 0; index7 <= tubeSegments; index7++) {
        const value4 = index6 / ringSegments * arc;
        const value5 = index7 / tubeSegments * Math.PI * 2;
        const value6 = radius + Math.cos(value5) * thickness;
        this.v(Math.sin(value4) * value6, Math.sin(value5) * thickness, Math.cos(value4) * value6, Math.sin(value4) * Math.cos(value5), Math.sin(value5), Math.cos(value4) * Math.cos(value5), value4 * radius, value5 * thickness);
      }
    }
    for (let index8 = 0; index8 < ringSegments; index8++) {
      for (let index9 = 0; index9 < tubeSegments; index9++) {
        const value7 = firstVertex + index9 + index8 * (tubeSegments + 1);
        this.quad(value7, value7 + tubeSegments + 1, value7 + tubeSegments + 2, value7 + 1);
      }
    }
    return this.end();
  }
  prism(outline, depth, options = {}) {
    const outerLoop = windPolygon(outline, true);
    const bevel = options.bevel ?? 0;
    const halfDepth = depth / 2;
    const heights = outerLoop.map(item8 => item8[1]);
    this.begin(options, Math.min(...heights), Math.max(...heights));
    const depthSegments = Math.max(1, Math.round((depth - 2 * bevel) / (options.seg ?? this.o.seg ?? 1.5)));
    const faceLoops = [];
    for (const [item, item2] of [[outerLoop, bevel], ...(options.holes ?? []).map(item8 => [windPolygon(item8, false), bevel])]) {
      const items = bevel > 0 ? insetPolygon(item, item2) : item;
      faceLoops.push(items.map(item8 => [item8[0], item8[1]]));
      outlineNormals(item, true, options.crease ?? 38).forEach(([item8, item9, item10, item11], index6) => {
        const vertexCount2 = this.vertexCount;
        for (let index7 = 0; index7 <= depthSegments; index7++) {
          const value6 = -halfDepth + bevel + (depth - 2 * bevel) * index7 / depthSegments;
          this.v(item8[0], item8[1], value6, item10[0], item10[1], 0, value6, item8[1]);
          this.v(item9[0], item9[1], value6, item11[0], item11[1], 0, value6, item9[1]);
        }
        for (let index8 = 0; index8 < depthSegments; index8++) {
          const value7 = vertexCount2 + index8 * 2;
          this.quad(value7, value7 + 1, value7 + 3, value7 + 2);
        }
        if (bevel <= 0) {
          return;
        }
        const item12 = items[index6];
        const item13 = items[(index6 + 1) % items.length];
        for (const item14 of [1, -1]) {
          const value8 = this.v(item8[0], item8[1], item14 * (halfDepth - bevel), item10[0], item10[1], 0);
          this.v(item9[0], item9[1], item14 * (halfDepth - bevel), item11[0], item11[1], 0);
          this.v(item13[0], item13[1], item14 * halfDepth, 0, 0, item14);
          this.v(item12[0], item12[1], item14 * halfDepth, 0, 0, item14);
          if (item14 > 0) {
            this.quad(value8, value8 + 1, value8 + 2, value8 + 3);
          } else {
            this.quad(value8, value8 + 3, value8 + 2, value8 + 1);
          }
        }
      });
    }
    if (options.faces !== false) {
      const apply = items2 => items2.map(item8 => new Vector2(item8[0], item8[1]));
      const value4 = ShapeUtils.triangulateShape(apply(faceLoops[0]), faceLoops.slice(1).map(apply));
      const value5 = faceLoops.flat();
      for (const item3 of [1, -1]) {
        const vertexCount = this.vertexCount;
        for (const item4 of value5) {
          this.v(item4[0], item4[1], item3 * halfDepth, 0, 0, item3, item4[0] * item3, item4[1]);
        }
        for (const [item5, item6, item7] of value4) {
          if ((value5[item6][0] - value5[item5][0]) * (value5[item7][1] - value5[item5][1]) - (value5[item7][0] - value5[item5][0]) * (value5[item6][1] - value5[item5][1]) > 0 === item3 > 0) {
            this.tri(vertexCount + item5, vertexCount + item6, vertexCount + item7);
          } else {
            this.tri(vertexCount + item5, vertexCount + item7, vertexCount + item6);
          }
        }
      }
    }
    return this.end();
  }
  plane(width, height, options = {}) {
    const segmentLength = options.seg ?? this.o.seg ?? 1.5;
    const columns = Math.max(options.bend ? 6 : 1, Math.round(width / segmentLength));
    const rows = Math.max(1, Math.round(height / segmentLength));
    const uvRect = options.rect ?? [0, 0, 1, 1];
    const bend = options.bend ?? 0;
    this.begin(options, -height / 2, height / 2);
    const firstVertex = this.vertexCount;
    for (let index6 = 0; index6 <= rows; index6++) {
      for (let index7 = 0; index7 <= columns; index7++) {
        const ratio = index7 / columns;
        const ratio2 = index6 / rows;
        const value4 = (ratio - .5) * 2;
        this.v((ratio - .5) * width, (ratio2 - .5) * height, bend * (1 - value4 * value4), bend * 4 * value4 / width, 0, 1, uvRect[0] + (uvRect[2] - uvRect[0]) * ratio, uvRect[1] + (uvRect[3] - uvRect[1]) * ratio2);
      }
    }
    for (let index8 = 0; index8 < rows; index8++) {
      for (let index9 = 0; index9 < columns; index9++) {
        const value5 = firstVertex + index9 + index8 * (columns + 1);
        this.quad(value5, value5 + 1, value5 + columns + 2, value5 + columns + 1);
      }
    }
    return this.end();
  }
  ground(width, depth, options = {}) {
    return this.plane(width, depth, {
      ...options,
      rot: [-Math.PI / 2, options.ry ?? 0, 0],
      ry: 0
    });
  }
  patch(a, b, c, d, options = {}) {
    const segmentLength = options.seg ?? this.o.seg ?? 1.5;
    const width = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const height = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const columns = options.nu ?? Math.max(1, Math.round(width / segmentLength));
    const rows = options.nv ?? Math.max(1, Math.round(height / segmentLength));
    const normal = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize();
    const uvRect = options.rect ?? [0, 0, width, height];
    const heights = [a[1], b[1], c[1], d[1]];
    this.begin(options, Math.min(...heights), Math.max(...heights));
    const firstVertex = this.vertexCount;
    for (let index6 = 0; index6 <= rows; index6++) {
      for (let index7 = 0; index7 <= columns; index7++) {
        const ratio = index7 / columns;
        const ratio2 = index6 / rows;
        const apply = value5 => (a[value5] * (1 - ratio) + b[value5] * ratio) * (1 - ratio2) + (d[value5] * (1 - ratio) + c[value5] * ratio) * ratio2;
        this.v(apply(0), apply(1), apply(2), normal.x, normal.y, normal.z, uvRect[0] + (uvRect[2] - uvRect[0]) * ratio, uvRect[1] + (uvRect[3] - uvRect[1]) * ratio2);
      }
    }
    for (let index8 = 0; index8 < rows; index8++) {
      for (let index9 = 0; index9 < columns; index9++) {
        const value4 = firstVertex + index9 + index8 * (columns + 1);
        this.quad(value4, value4 + 1, value4 + columns + 2, value4 + columns + 1);
      }
    }
    return this.end();
  }
  loft(rings, options = {}) {
    const ringSize = rings[0].length;
    const ringCount = rings.length;
    let minY = 1 / 0;
    let maxY = -1 / 0;
    for (const ring of rings) {
      for (const item of ring) {
        minY = Math.min(minY, item[1]);
        maxY = Math.max(maxY, item[1]);
      }
    }
    this.begin(options, minY, maxY);
    const isBoundaryOrDuplicate = (first, second) => first < 0 || second >= ringCount || rings[first].every((item5, index12) => item5[0] === rings[second][index12][0] && item5[1] === rings[second][index12][1] && item5[2] === rings[second][index12][2]);
    const firstVertex = this.vertexCount;
    for (let index6 = 0; index6 < ringCount; index6++) {
      if (options.colors) {
        this.tint(options.colors[Math.min(index6, options.colors.length - 1)]);
      }
      const ring2 = rings[isBoundaryOrDuplicate(index6 - 1, index6) ? index6 : index6 - 1];
      const ring3 = rings[isBoundaryOrDuplicate(index6, index6 + 1) ? index6 : index6 + 1];
      for (let index7 = 0; index7 <= ringSize; index7++) {
        const value4 = rings[index6][index7 % ringSize];
        const value5 = rings[index6][(index7 - 1 + ringSize) % ringSize];
        const value6 = rings[index6][(index7 + 1) % ringSize];
        const value7 = ring2[index7 % ringSize];
        const value8 = ring3[index7 % ringSize];
        const value9 = value6[0] - value5[0];
        const value10 = value6[1] - value5[1];
        const value11 = value6[2] - value5[2];
        const value12 = value8[0] - value7[0];
        const value13 = value8[1] - value7[1];
        const value14 = value8[2] - value7[2];
        this.v(value4[0], value4[1], value4[2], value10 * value14 - value11 * value13, value11 * value12 - value9 * value14, value9 * value13 - value10 * value12, index7 / ringSize, index6 / Math.max(1, ringCount - 1));
      }
    }
    for (let index8 = 0; index8 < ringCount - 1; index8++) {
      if (!isBoundaryOrDuplicate(index8, index8 + 1)) {
        for (let index9 = 0; index9 < ringSize; index9++) {
          const value15 = firstVertex + index9 + index8 * (ringSize + 1);
          this.quad(value15, value15 + 1, value15 + ringSize + 2, value15 + ringSize + 1);
        }
      }
    }
    const capMode = options.cap ?? "both";
    for (const item2 of [0, 1]) {
      if (capMode === "none" || item2 === 0 && capMode === "end" || item2 === 1 && capMode === "start") {
        continue;
      }
      const ring4 = rings[item2 ? ringCount - 1 : 0];
      const items = [0, 0, 0];
      for (const item3 of ring4) {
        items[0] += item3[0] / ringSize;
        items[1] += item3[1] / ringSize;
        items[2] += item3[2] / ringSize;
      }
      let result = 0;
      let result2 = 0;
      let result3 = 0;
      for (let index10 = 0; index10 < ringSize; index10++) {
        const value16 = ring4[index10];
        const value17 = ring4[(index10 + 1) % ringSize];
        result += (value16[1] - items[1]) * (value17[2] - items[2]) - (value16[2] - items[2]) * (value17[1] - items[1]);
        result2 += (value16[2] - items[2]) * (value17[0] - items[0]) - (value16[0] - items[0]) * (value17[2] - items[2]);
        result3 += (value16[0] - items[0]) * (value17[1] - items[1]) - (value16[1] - items[1]) * (value17[0] - items[0]);
      }
      const value18 = item2 ? 1 : -1;
      const value19 = this.v(items[0], items[1], items[2], result * value18, result2 * value18, result3 * value18);
      const vertexCount = this.vertexCount;
      for (const item4 of ring4) {
        this.v(item4[0], item4[1], item4[2], result * value18, result2 * value18, result3 * value18);
      }
      for (let index11 = 0; index11 < ringSize; index11++) {
        if (item2) {
          this.tri(value19, vertexCount + index11, vertexCount + (index11 + 1) % ringSize);
        } else {
          this.tri(value19, vertexCount + (index11 + 1) % ringSize, vertexCount + index11);
        }
      }
    }
    return this.end();
  }
  geo(geometry, options = {}) {
    const positions = geometry.getAttribute("position");
    if (!geometry.getAttribute("normal")) {
      geometry.computeVertexNormals();
    }
    const normals = geometry.getAttribute("normal");
    const uvs = geometry.getAttribute("uv");
    const colors = geometry.getAttribute("color");
    geometry.computeBoundingBox();
    this.begin(options, geometry.boundingBox.min.y, geometry.boundingBox.max.y);
    const firstVertex = this.vertexCount;
    const {
      r: baseRed,
      g: baseGreen,
      b: baseBlue
    } = tintScratch;
    for (let index6 = 0; index6 < positions.count; index6++) {
      if (colors) {
        tintScratch.setRGB(baseRed * colors.getX(index6), baseGreen * colors.getY(index6), baseBlue * colors.getZ(index6));
      }
      this.v(positions.getX(index6), positions.getY(index6), positions.getZ(index6), normals.getX(index6), normals.getY(index6), normals.getZ(index6), uvs ? uvs.getX(index6) : 0, uvs ? uvs.getY(index6) : 0);
    }
    const indices = geometry.index;
    const resolveIndex = value4 => firstVertex + (indices ? indices.getX(value4) : value4);
    for (let index7 = 0; index7 < (indices ? indices.count : positions.count); index7 += 3) {
      this.tri(resolveIndex(index7), resolveIndex(index7 + 1), resolveIndex(index7 + 2));
    }
    return this.end();
  }
  occlude(grid) {
    if ((this.o.occlude ?? !(this.o.glow || this.material.transparent || this.o.sway)) && this.ni) {
      grid.addTriangles(this.pos.a, this.idx, this.ni);
    }
  }
  get set() {
    const {
      o: options
    } = this;
    if (this.material.userData.kinds) {
      return [this.material.id, options.receive ?? true, options.renderOrder ?? 0, options.reflect ?? true, options.whole ?? false, !!options.uv, !!options.sway, options.baked ?? true].join();
    }
    return this.name;
  }
  take(sector, indices, writeOffset, vertexOffset, bounds) {
    for (const run of this.runs) {
      if (!(sector !== null && run.sector !== sector)) {
        if (vertexOffset) {
          for (let index6 = 0; index6 < run.count; index6++) {
            indices[writeOffset + index6] = this.idx[run.start + index6] + vertexOffset;
          }
        } else {
          indices.set(this.idx.subarray(run.start, run.start + run.count), writeOffset);
        }
        writeOffset += run.count;
        extendBounds(bounds, this.pos.a, run.v0 * 3, run.v1 * 3);
      }
    }
    return writeOffset;
  }
  has(sector) {
    return this.runs.some(item => item.sector === sector);
  }
  shade(shadowSectors) {
    const positions = this.pos.a;
    const remappedIndices = new Int32Array(this.vertexCount);
    const skipNegativeZSector = !this.o.whole && this.ni / 3 > 2500;
    for (const [shadowSector, shadowSector2] of shadowSectors) {
      if (!(skipNegativeZSector && shadowSector === backSector)) {
        remappedIndices.fill(-1);
        for (const run of this.runs) {
          if (run.sector === shadowSector) {
            for (let index6 = run.start; index6 < run.start + run.count; index6++) {
              const value4 = this.idx[index6];
              if (remappedIndices[value4] < 0) {
                shadowSector2.at.room(3);
                remappedIndices[value4] = shadowSector2.at.n / 3;
                for (let index7 = 0; index7 < 3; index7++) {
                  shadowSector2.at.a[shadowSector2.at.n++] = positions[value4 * 3 + index7];
                }
              }
              shadowSector2.idx.push(remappedIndices[value4]);
            }
          }
        }
      }
    }
  }
}
// Pack attributes in layer order and offset indices in sector order, bounding each range and emitting one opaque mesh or a transparent mesh per sector when split.
function mergeGeometryLayers(layers, parent, grid, strength, worldMatrix) {
  const {
    o: options,
    material
  } = layers[0];
  const vertexCount = layers.reduce((first, second) => first + second.vertexCount, 0);
  const indexCount = layers.reduce((first, second) => first + second.triangleCount, 0) * 3;
  const joinAttributes = (target, y, callback) => {
    let result2 = 0;
    for (const layer3 of layers) {
      target.set(callback(layer3, layer3.vertexCount), result2 * y);
      result2 += layer3.vertexCount;
    }
    return target;
  };
  const attributes = {};
  attributes.position = new BufferAttribute(joinAttributes(new Float32Array(vertexCount * 3), 3, (first, second) => first.pos.a.subarray(0, second * 3)), 3);
  const normalKindBuffer = new InterleavedBuffer(joinAttributes(new Int8Array(vertexCount * 4), 4, (first, second) => packNormals(first.nrm.a, second, first.kind)), 4);
  attributes.normal = new InterleavedBufferAttribute(normalKindBuffer, 3, 0, true);
  if (material.userData.kinds) {
    attributes.aKind = new InterleavedBufferAttribute(normalKindBuffer, 1, 3);
  }
  if (options.glow) {
    attributes.color = new BufferAttribute(joinAttributes(new Float32Array(vertexCount * 3), 3, (first, second) => first.col.a.subarray(0, second * 3)), 3);
  } else {
    attributes.color = new InterleavedBufferAttribute(new InterleavedBuffer(joinAttributes(new Uint16Array(vertexCount * 4), 4, (first, second) => packColors(first.col.a, second)), 4), 3, 0, true);
  }
  if (options.uv) {
    attributes.uv = new BufferAttribute(joinAttributes(new Float32Array(vertexCount * 2), 2, (first, second) => first.uvs.a.subarray(0, second * 2)), 2);
  }
  if (options.glow) {
    attributes.aFx = new BufferAttribute(joinAttributes(new Float32Array(vertexCount * 4), 4, (first, second) => first.fx.a.subarray(0, second * 4)), 4);
  }
  if (options.sway) {
    attributes.aSway = new BufferAttribute(joinAttributes(new Float32Array(vertexCount), 1, (first, second) => first.sway.a.subarray(0, second)), 1);
  }
  if (options.baked ?? !options.glow) {
    attributes.aLamp = new BufferAttribute(joinAttributes(new Uint8Array(vertexCount * 4), 4, (first, second) => grid ? grid.vertices(worldMatrix ? transformVertices(first.pos.a, second, worldMatrix) : first.pos.a, first.nrm.a, second, strength) : new Uint8Array(second * 4).map((item5, index) => index % 4 === 3 ? 255 : 0)), 4, true);
  }
  const sectors = !options.whole && indexCount / 9 > 2500 ? sectorOrder.filter(item5 => layers.some(item6 => item6.has(item5))) : [null];
  for (const item of material.transparent ? sectors.map(item5 => [item5]) : [sectors]) {
    const box3 = new Box3();
    const items = [];
    const values = vertexCount < 65536 ? new Uint16Array(indexCount) : new Uint32Array(indexCount);
    let start = 0;
    for (const item2 of item) {
      const options2 = {
        box: new Box3(),
        start,
        count: 0
      };
      let result = 0;
      for (const layer of layers) {
        start = layer.take(item2, values, start, result, options2.box);
        result += layer.vertexCount;
      }
      options2.count = start - options2.start;
      box3.union(options2.box);
      items.push(options2);
    }
    const bufferGeometry = new BufferGeometry();
    for (const [item3, item4] of Object.entries(attributes)) {
      bufferGeometry.setAttribute(item3, item4);
    }
    bufferGeometry.setIndex(new BufferAttribute(start < indexCount ? values.slice(0, start) : values, 1));
    bufferGeometry.boundingBox = box3;
    bufferGeometry.boundingSphere = box3.getBoundingSphere(new Sphere());
    const mesh = new Mesh(bufferGeometry, material);
    mesh.name = `${layers.map(entry => entry.name).join("+")}:${item[0] ?? 0}`;
    mesh.castShadow = layers.some(item5 => item5.o.cast) && item.some(item5 => item5 !== backSector);
    mesh.receiveShadow = options.receive ?? !options.glow;
    mesh.renderOrder = options.renderOrder ?? 0;
    mesh.matrixAutoUpdate = false;
    mesh.userData.noReflect = options.reflect === false;
    mesh.userData.cullBox = box3;
    if (items.length > 1) {
      mesh.userData.sectors = items;
    }
    for (const layer2 of layers) {
      layer2.meshes.push(mesh);
    }
    parent.add(mesh);
  }
}
const canPackMaterial = material => !material.alphaToCoverage && !(material.alphaTest > 0 && (material.alphaMap || material.map)) && material.shadowSide === null;
function packNormals(normals, vertexCount, extra) {
  const int8Array = new Int8Array(vertexCount * 4);
  for (let index = 0, index2 = 0, index3 = vertexCount * 3; index < index3; index += 3, index2 += 4) {
    int8Array[index2] = Math.round(normals[index] * 127);
    int8Array[index2 + 1] = Math.round(normals[index + 1] * 127);
    int8Array[index2 + 2] = Math.round(normals[index + 2] * 127);
    int8Array[index2 + 3] = extra;
  }
  return int8Array;
}
function packColors(colors, vertexCount) {
  const uint16Array = new Uint16Array(vertexCount * 4);
  for (let index = 0, index2 = 0, index3 = vertexCount * 3; index < index3; index += 3, index2 += 4) {
    uint16Array[index2] = Math.min(65535, Math.max(0, colors[index] * 65535));
    uint16Array[index2 + 1] = Math.min(65535, Math.max(0, colors[index + 1] * 65535));
    uint16Array[index2 + 2] = Math.min(65535, Math.max(0, colors[index + 2] * 65535));
  }
  return uint16Array;
}
function extendBounds(bounds, vertices, start, end) {
  let result = bounds.min.x;
  let result2 = bounds.min.y;
  let result3 = bounds.min.z;
  let result4 = bounds.max.x;
  let result5 = bounds.max.y;
  let result6 = bounds.max.z;
  for (let index = start; index < end; index += 3) {
    const vertice = vertices[index];
    const vertice2 = vertices[index + 1];
    const vertice3 = vertices[index + 2];
    if (vertice < result) {
      result = vertice;
    }
    if (vertice > result4) {
      result4 = vertice;
    }
    if (vertice2 < result2) {
      result2 = vertice2;
    }
    if (vertice2 > result5) {
      result5 = vertice2;
    }
    if (vertice3 < result3) {
      result3 = vertice3;
    }
    if (vertice3 > result6) {
      result6 = vertice3;
    }
  }
  bounds.min.set(result, result2, result3);
  bounds.max.set(result4, result5, result6);
}
function transformVertices(points, count, transform) {
  const float32Array = new Float32Array(count * 3);
  for (let index = 0; index < count; index++) {
    vertexScratch.fromArray(points, index * 3).applyMatrix4(transform).toArray(float32Array, index * 3);
  }
  return float32Array;
}
function outlineNormals(points, closed, smooth) {
  const length = points.length;
  const value = closed ? length : length - 1;
  const items = [];
  for (let index = 0; index < value; index++) {
    const point = points[index];
    const point2 = points[(index + 1) % length];
    const value2 = point2[0] - point[0];
    const value3 = point2[1] - point[1];
    const value4 = Math.hypot(value2, value3) || 1;
    items.push([value3 / value4, -value2 / value4]);
  }
  const cosine = Math.cos(smooth * Math.PI / 180);
  const apply = (first, second) => {
    if (!first || first[0] * second[0] + first[1] * second[1] <= cosine) {
      return second;
    }
    const value5 = first[0] + second[0];
    const value6 = first[1] + second[1];
    const value7 = Math.hypot(value5, value6) || 1;
    return [value5 / value7, value6 / value7];
  };
  return items.map((item, index2) => [points[index2], points[(index2 + 1) % length], apply(closed ? items[(index2 - 1 + value) % value] : items[index2 - 1], item), apply(closed ? items[(index2 + 1) % value] : items[index2 + 1], item)]);
}
function windPolygon(points, positive) {
  let result = 0;
  for (let index = 0; index < points.length; index++) {
    const point = points[index];
    const point2 = points[(index + 1) % points.length];
    result += point[0] * point2[1] - point2[0] * point[1];
  }
  if (result > 0 === positive) {
    return points;
  }
  return [...points].reverse();
}
function insetPolygon(points, distance) {
  const length = points.length;
  return points.map((item, index) => {
    const point = points[(index - 1 + length) % length];
    const point2 = points[(index + 1) % length];
    const value = Math.hypot(item[0] - point[0], item[1] - point[1]) || 1;
    const value2 = Math.hypot(point2[0] - item[0], point2[1] - item[1]) || 1;
    const items = [-(item[1] - point[1]) / value, (item[0] - point[0]) / value];
    const items2 = [-(point2[1] - item[1]) / value2, (point2[0] - item[0]) / value2];
    const maxValue = Math.max(.35, 1 + items[0] * items2[0] + items[1] * items2[1]);
    return [item[0] + (items[0] + items2[0]) / maxValue * distance, item[1] + (items[1] + items2[1]) / maxValue * distance];
  });
}
function smoothPath(points, segments, closed = false) {
  const catmullRomCurve3 = new CatmullRomCurve3(points.map(item => new Vector3(item[0], item[1], item[2])), closed, "centripetal");
  const items = [];
  for (let index = 0; index < (closed ? segments : segments + 1); index++) {
    const point = catmullRomCurve3.getPoint(index / segments);
    items.push([point.x, point.y, point.z]);
  }
  return items;
}
function hangingCurve(from, to, sag, segments = 16) {
  const items = [];
  for (let index = 0; index <= segments; index++) {
    const ratio = index / segments;
    items.push([from[0] + (to[0] - from[0]) * ratio, from[1] + (to[1] - from[1]) * ratio - sag * 4 * ratio * (1 - ratio), from[2] + (to[2] - from[2]) * ratio]);
  }
  return items;
}
function roundedRectangle(width, height, radius, segments = 5) {
  const items = [];
  for (const [item, item2, item3] of [[width / 2 - radius, height / 2 - radius, 0], [-width / 2 + radius, height / 2 - radius, 90], [-width / 2 + radius, -height / 2 + radius, 180], [width / 2 - radius, -height / 2 + radius, 270]]) {
    for (let index = 0; index <= segments; index++) {
      const ratio = (item3 + 90 * index / segments) * Math.PI / 180;
      items.push([item + Math.cos(ratio) * radius, item2 + Math.sin(ratio) * radius]);
    }
  }
  return items;
}
// Share a seeded random stream and a material cache keyed by layer name with parts, keeping geometry local to each builder until batching and shadow extraction.
class CourtGeometryBuilder {
  constructor(seed = 1, sharedMaterials = new Map(), originMatrix) {
    this.shared = sharedMaterials;
    this.origin = originMatrix;
    this.rng = new SeededRandom(seed);
  }
  rng;
  layers = new Map();
  matrix = new Matrix4();
  part(originMatrix) {
    const partBuilder = new CourtGeometryBuilder(1, this.shared, originMatrix);
    partBuilder.rng = this.rng;
    return partBuilder;
  }
  layer(name, materialOrFactory, options = {}) {
    const existingLayer = this.layers.get(name);
    if (existingLayer) {
      return existingLayer;
    }
    let material = this.shared.get(name);
    if (!material) {
      if (!materialOrFactory) {
        throw new Error(`courts/kit: layer '${name}' does not exist yet, give it a material`);
      }
      material = typeof materialOrFactory == "function" ? materialOrFactory() : materialOrFactory;
      this.shared.set(name, material);
    }
    const layer = new GeometryLayer(this, name, material, options);
    this.layers.set(name, layer);
    return layer;
  }
  group(placement, build) {
    const previousMatrix = this.matrix.clone();
    this.matrix.multiply(placementMatrix(placement));
    build();
    this.matrix.copy(previousMatrix);
  }
  world(point) {
    vertexScratch.set(point[0], point[1], point[2]).applyMatrix4(this.matrix);
    if (this.origin) {
      vertexScratch.applyMatrix4(this.origin);
    }
    return [vertexScratch.x, vertexScratch.y, vertexScratch.z];
  }
  local(point) {
    vertexScratch.set(point[0], point[1], point[2]).applyMatrix4(this.matrix);
    return [vertexScratch.x, vertexScratch.y, vertexScratch.z];
  }
  get triangles() {
    let triangleCount = 0;
    for (const item of this.layers.values()) {
      triangleCount += item.triangleCount;
    }
    return triangleCount;
  }
  occlude(lightBaker) {
    for (const item of this.layers.values()) {
      item.occlude(lightBaker);
    }
  }
  finish(parent, lightBaker, aoStrength = 1, worldMatrix) {
    const batches = new Map();
    for (const item of this.layers.values()) {
      if (!item.triangleCount) {
        continue;
      }
      const value4 = worldMatrix ? `${item.set},${item.o.cast ?? false}` : item.set;
      const items = batches.get(value4);
      if (items) {
        items.push(item);
      } else {
        batches.set(value4, [item]);
      }
    }
    for (const item2 of batches.values()) {
      mergeGeometryLayers(item2, parent, lightBaker, aoStrength, worldMatrix);
    }
  }
  shade() {
    const shadowMeshes = [];
    for (const item of [false, true]) {
      const values = [...this.layers.values()].filter(item3 => item3.o.cast && item3.triangleCount && item3.material.visible && item3.material.side === DoubleSide === item && item3.material.side !== BackSide && canPackMaterial(item3.material));
      if (!values.length) {
        continue;
      }
      const lookup = new Map(sectorOrder.map(item3 => [item3, {
        at: new FloatStream(),
        idx: []
      }]));
      for (const value4 of values) {
        value4.shade(lookup);
        for (const mesh of value4.meshes) {
          mesh.castShadow = false;
        }
      }
      const items = [...lookup.values()].filter(item3 => item3.idx.length);
      const float32Array = new Float32Array(items.reduce((first, second) => first + second.at.n, 0));
      const uint32Array = new Uint32Array(items.reduce((first, second) => first + second.idx.length, 0));
      const items2 = [];
      let result = 0;
      let start = 0;
      for (const {
        at,
        idx
      } of items) {
        const box = new Box3();
        extendBounds(box, at.a, 0, at.n);
        float32Array.set(at.a.subarray(0, at.n), result);
        items2.push({
          box,
          start,
          count: idx.length
        });
        for (const item2 of idx) {
          uint32Array[start++] = item2 + result / 3;
        }
        result += at.n;
      }
      const bufferGeometry = new BufferGeometry();
      bufferGeometry.setAttribute("position", new BufferAttribute(float32Array, 3));
      bufferGeometry.setIndex(new BufferAttribute(uint32Array, 1));
      const mesh2 = new Mesh(bufferGeometry, new MeshDepthMaterial({
        side: item ? DoubleSide : FrontSide
      }));
      mesh2.name = item ? "shade of cloth" : "shade";
      mesh2.castShadow = true;
      mesh2.matrixAutoUpdate = false;
      mesh2.layers.set(shadowLayer);
      mesh2.userData.sectors = items2;
      shadowMeshes.push(mesh2);
    }
    return shadowMeshes;
  }
}
// Set a transform and optional color per placement on one instanced mesh, apply shadow defaults and compute both bounds after all instances are placed.
function buildInstances(geometry, material, transforms, options = {}) {
  const mesh = new InstancedMesh(geometry, material, transforms.length);
  transforms.forEach((item, index) => {
    mesh.setMatrixAt(index, placementMatrix(item, tempTransform));
    if (item.color !== undefined) {
      mesh.setColorAt(index, newColor(item.color));
    }
  });
  mesh.castShadow = options.cast ?? false;
  mesh.receiveShadow = options.receive ?? true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  return mesh;
}

export { CourtGeometryBuilder, OcclusionGrid, bakedLightRange, bakedLightScale, batchMaterials, buildInstances, glowModes, hangingCurve, makeGlowMaterial, makeSurfaceMaterial, patchSurfaceShader, placementMatrix, roundedRectangle, shadowLayer, smoothPath }
