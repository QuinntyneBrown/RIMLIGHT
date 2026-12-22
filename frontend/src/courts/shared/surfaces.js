// Surface presets, paint, floor shader and construction. See issues 043.

import { BufferAttribute, BufferGeometry, Camera, CanvasTexture, DataTexture, DepthTexture, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NearestFilter, NoColorSpace, PerspectiveCamera, Plane, PlaneGeometry, RGBAFormat, RawShaderMaterial, Scene, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three'
import { sharedSceneUniforms } from '../../render/graphics.js'
import { newColor } from '../../presentation/focus.js'
import { courtDimensions } from '../../catalog/rules.js'
import { appendChunk, latticeNoiseGLSL, latticeUniforms, modifyShader, paintCanvas } from '../../render/geometry.js'
import { bakedLightRange, bakedLightScale, patchSurfaceShader } from './primitives.js'
import { createStageMaterial } from '../../presentation/studio-materials.js'

// Define grain repeat size in meters, layout, roughness, relief, paint wear response and the height and albedo functions for each of the eleven surfaces.
const surfacesFloorMaterials = {
  asphalt: {
    tile: 2.1,
    color: "#4a4c54",
    rough: .88,
    bump: 1,
    bite: 1,
    n: 120,
    layout: {
      kind: "none",
      size: [1, 1],
      gap: 0,
      vary: 0
    },
    glsl: `
      float hgt( vec2 p ) {
        vec4 a = kVoro( p, vec2( T ), 0.95 ), b = kVoro( p * 2.0 + 7.0, vec2( T * 2.0 ), 1.0 );
        float big = step( 0.42, kHash( a.zw + 3.0 ) ) * smoothstep( 0.62, 0.12, a.x ), small = smoothstep( 0.6, 0.1, b.x ) * 0.6;
        return clamp( max( big, small ) * 0.85 + kNoise( p * 4.0, vec2( T * 4.0 ) ) * 0.15, 0.0, 1.0 );
      }
      vec4 alb( vec2 p, float h ) {
        vec4 a = kVoro( p, vec2( T ), 0.95 ); float r = kHash( a.zw + 11.0 ), big = step( 0.42, kHash( a.zw + 3.0 ) ) * smoothstep( 0.6, 0.35, a.x );
        vec3 stone = mix( vec3( 0.80, 0.82, 0.90 ), vec3( 1.42, 1.34, 1.22 ), r * r );
        vec3 c = mix( vec3( 0.80, 0.80, 0.84 ), stone, big * 0.75 ) * ( 0.78 + 0.34 * h );
        return vec4( c, 1.06 - 0.2 * big );
      }`
  },
  concrete: {
    tile: 2.4,
    color: "#8d8b88",
    rough: .86,
    bump: .55,
    bite: .55,
    n: 24,
    layout: {
      kind: "panels",
      size: [3.1, 3.5],
      gap: .014,
      vary: .05
    },
    glsl: `
      float hgt( vec2 p ) {
        vec4 v = kVoro( p * 3.0, vec2( T * 3.0 ), 1.0 ); float pit = step( 0.86, kHash( v.zw ) ) * smoothstep( 0.30, 0.10, v.x );
        return clamp( 0.62 + ( kFbm( p * 2.0, vec2( T * 2.0 ), 5 ) - 0.5 ) * 0.5 + ( kNoise( p * 22.0, vec2( T * 22.0 ) ) - 0.5 ) * 0.22 - pit * 0.6, 0.0, 1.0 );
      }
      vec4 alb( vec2 p, float h ) {
        float a = kFbm( p, vec2( T ), 4 ), s = kNoise( p * 30.0, vec2( T * 30.0 ) );
        return vec4( vec3( 0.86 + a * 0.24 + ( s - 0.5 ) * 0.12 ) * mix( vec3( 1.02, 1.0, 0.97 ), vec3( 0.97, 1.0, 1.03 ), a ) * ( 0.8 + 0.28 * h ), 1.05 - 0.15 * a );
      }`
  },
  icecrete: {
    tile: 2.4,
    color: "#8fa3b5",
    rough: .42,
    bump: .4,
    bite: .5,
    n: 24,
    layout: {
      kind: "panels",
      size: [6.2, 3.5],
      gap: .018,
      vary: .05
    },
    glsl: `
      float hgt( vec2 p ) {
        float v = kVoroEdge( p * 1.5, vec2( T * 1.5 ), 1.0 );
        return clamp( 0.6 + ( kFbm( p * 2.0, vec2( T * 2.0 ), 5 ) - 0.5 ) * 0.42 - smoothstep( 0.03, 0.0, v ) * 0.22 * kNoise( p * 0.5, vec2( T * 0.5 ) ), 0.0, 1.0 );
      }
      vec4 alb( vec2 p, float h ) {
        float a = kFbm( p, vec2( T ), 5 ), frost = smoothstep( 0.52, 0.8, kFbm( p * 3.0 + 9.0, vec2( T * 3.0 ), 4 ) ), spark = step( 0.985, kHash( floor( p * 40.0 ) ) );
        return vec4( vec3( 0.84 + a * 0.26 ) + frost * vec3( 0.22, 0.26, 0.30 ) + spark * 0.35 * frost, 0.75 + frost * 1.1 );
      }`
  },
  wood: {
    tile: 2.4,
    color: "#a9793f",
    rough: .55,
    bump: .5,
    bite: .7,
    n: 12,
    layout: {
      kind: "planks",
      size: [3.4, .17],
      gap: .007,
      vary: .16
    },
    glsl: `
      float rings( vec2 p ) { float w = kFbm( p * vec2( 0.5, 2.0 ), vec2( T * 0.5, T * 2.0 ), 4 ); return 0.5 + 0.5 * sin( ( p.y * 1.4 + w * 5.0 ) * 6.2831 ); }
      float pores( vec2 p ) { return smoothstep( 0.62, 0.9, kNoise( p * vec2( 5.0, 90.0 ), vec2( T * 5.0, T * 90.0 ) ) ); }
      float hgt( vec2 p ) { return clamp( 0.72 - pores( p ) * 0.45 - rings( p ) * 0.14 - kNoise( p * vec2( 2.0, 60.0 ), vec2( T * 2.0, T * 60.0 ) ) * 0.12, 0.0, 1.0 ); }
      vec4 alb( vec2 p, float h ) {
        float r = rings( p ), f = kNoise( p * vec2( 1.0, 34.0 ), vec2( T, T * 34.0 ) );
        return vec4( mix( vec3( 1.12, 1.06, 0.96 ), vec3( 0.80, 0.70, 0.58 ), r * 0.55 + f * 0.25 ) * ( 0.72 + 0.4 * h ), 0.95 + pores( p ) * 0.4 );
      }`
  },
  tile: {
    tile: 1.6,
    color: "#bfe3de",
    rough: .16,
    bump: .16,
    bite: .25,
    n: 16,
    layout: {
      kind: "tiles",
      size: [.2, .2],
      gap: .008,
      vary: .1
    },
    glsl: `
      float hgt( vec2 p ) { return 0.6 + ( kFbm( p, vec2( T ), 4 ) - 0.5 ) * 0.7; }
      vec4 alb( vec2 p, float h ) { float a = kFbm( p * 2.0, vec2( T * 2.0 ), 4 ), s = step( 0.988, kHash( floor( p * 26.0 ) ) ); return vec4( vec3( 0.94 + a * 0.12 - s * 0.10 ), 0.8 + a * 0.6 ); }`
  },
  rubber: {
    tile: 1.5,
    color: "#4a6270",
    rough: .93,
    bump: .55,
    bite: .6,
    n: 200,
    layout: {
      kind: "none",
      size: [1, 1],
      gap: 0,
      vary: 0
    },
    glsl: `
      float hgt( vec2 p ) { vec4 v = kVoro( p, vec2( T ), 1.0 ); return clamp( smoothstep( 0.75, 0.05, v.x ) * ( 0.55 + 0.45 * kHash( v.zw ) ), 0.0, 1.0 ); }
      vec4 alb( vec2 p, float h ) {
        vec4 v = kVoro( p, vec2( T ), 1.0 ); float r = kHash( v.zw + 5.0 );
        return vec4( vec3( r > 0.90 ? 1.55 : r < 0.12 ? 0.55 : 0.92 + r * 0.16 ) * ( 0.76 + 0.34 * h ), 1.0 );
      }`
  },
  terrazzo: {
    tile: 1.9,
    color: "#e2dccf",
    rough: .13,
    bump: .05,
    bite: .2,
    n: 54,
    layout: {
      kind: "panels",
      size: [2.2, 2.2],
      gap: .008,
      vary: .02
    },
    glsl: `
      float hgt( vec2 p ) { return 0.6 + ( kFbm( p * 0.5, vec2( T * 0.5 ), 3 ) - 0.5 ) * 0.5; }
      vec4 alb( vec2 p, float h ) {
        vec3 c = vec3( 1.0 + ( kNoise( p * 9.0, vec2( T * 9.0 ) ) - 0.5 ) * 0.05 );
        for ( int i = 0; i < 2 * K_ONE; i++ ) {
          float s = i == 0 ? 1.0 : 2.0; vec2 q = p * s + float( i ) * 13.0, per = vec2( T * s ); vec4 v = kVoro( q, per, 0.9 ); float e = kVoroEdge( q, per, 0.9 );
          float r = kHash( v.zw + 7.0 ), on = step( i == 0 ? 0.45 : 0.25, kHash( v.zw + 1.0 ) ) * smoothstep( 0.10, 0.14, e );
          vec3 chip = r < 0.30 ? vec3( 0.62, 0.60, 0.58 ) : r < 0.52 ? vec3( 0.90, 0.72, 0.55 ) : r < 0.70 ? vec3( 0.55, 0.68, 0.60 ) : r < 0.86 ? vec3( 1.10, 1.08, 1.05 ) : vec3( 0.36, 0.38, 0.40 );
          c = mix( c, chip * ( 0.92 + 0.16 * kNoise( p * 6.0, vec2( T * 6.0 ) ) ), on * 0.85 );
        }
        return vec4( c, 0.9 + kNoise( p, vec2( T ) ) * 0.3 );
      }`
  },
  clay: {
    tile: 2.6,
    color: "#b5623c",
    rough: .95,
    bump: .45,
    bite: .8,
    n: 20,
    layout: {
      kind: "none",
      size: [1, 1],
      gap: 0,
      vary: 0
    },
    glsl: `
      float hgt( vec2 p ) { return clamp( 0.45 + ( kFbm( p, vec2( T ), 5 ) - 0.5 ) * 0.6 + ( kNoise( p * vec2( 2.0, 40.0 ), vec2( T * 2.0, T * 40.0 ) ) - 0.5 ) * 0.22 + ( kNoise( p * 36.0, vec2( T * 36.0 ) ) - 0.5 ) * 0.3, 0.0, 1.0 ); }
      vec4 alb( vec2 p, float h ) { float a = kFbm( p * 1.0 + 3.0, vec2( T ), 4 ); return vec4( mix( vec3( 0.84, 0.78, 0.76 ), vec3( 1.18, 1.14, 1.08 ), a ) * ( 0.82 + 0.3 * h ), 1.0 ); }`
  },
  stone: {
    tile: 2.2,
    color: "#74787f",
    rough: .6,
    bump: .9,
    bite: .7,
    n: 14,
    layout: {
      kind: "slabs",
      size: [.92, .56],
      gap: .016,
      vary: .16
    },
    glsl: `
      float hgt( vec2 p ) { float a = kFbm( p, vec2( T ), 6 ), r = 1.0 - abs( kFbm( p * 2.0 + 5.0, vec2( T * 2.0 ), 4 ) - 0.5 ) * 4.0; return clamp( 0.3 + a * 0.6 + max( r, 0.0 ) * 0.12 + ( kNoise( p * 40.0, vec2( T * 40.0 ) ) - 0.5 ) * 0.10, 0.0, 1.0 ); }
      vec4 alb( vec2 p, float h ) { float a = kFbm( p * 1.0 + 8.0, vec2( T ), 5 ), m = step( 0.95, kHash( floor( p * 34.0 ) ) ); return vec4( mix( vec3( 0.82, 0.86, 0.92 ), vec3( 1.16, 1.10, 1.02 ), a ) * ( 0.76 + 0.4 * h ) + m * 0.12, 0.8 + a * 0.45 ); }`
  },
  metal: {
    tile: 1.44,
    color: "#7b838c",
    rough: .42,
    bump: .8,
    bite: .7,
    n: 24,
    layout: {
      kind: "plates",
      size: [2.4, 1.2],
      gap: .01,
      vary: .08
    },
    glsl: `
      float tread( vec2 p ) { vec2 c = p * 1.0, id = floor( c ), f = fract( c ) - 0.5; float s = mod( id.x + id.y, 2.0 ) * 2.0 - 1.0; f = mat2( 0.7071, 0.7071 * s, -0.7071 * s, 0.7071 ) * f; return 1.0 - smoothstep( 0.15, 0.2, length( vec2( f.x * 0.42, f.y * 1.9 ) ) ); }
      float hgt( vec2 p ) { return clamp( 0.35 + tread( p ) * 0.5 + ( kNoise( p * vec2( 3.0, 60.0 ), vec2( T * 3.0, T * 60.0 ) ) - 0.5 ) * 0.10, 0.0, 1.0 ); }
      vec4 alb( vec2 p, float h ) { float a = kFbm( p, vec2( T ), 4 ); return vec4( vec3( 0.86 + a * 0.2 + tread( p ) * 0.2 ), 1.1 - tread( p ) * 0.45 + a * 0.2 ); }`
  },
  polished: {
    tile: 2,
    color: "#15161c",
    rough: .07,
    bump: .05,
    bite: .15,
    n: 16,
    layout: {
      kind: "panels",
      size: [3.1, 3.5],
      gap: .006,
      vary: .04
    },
    glsl: `
      float hgt( vec2 p ) { return 0.6 + ( kFbm( p * 0.5, vec2( T * 0.5 ), 3 ) - 0.5 ) * 0.6; }
      vec4 alb( vec2 p, float h ) { float a = kFbm( p, vec2( T ), 5 ), s = smoothstep( 0.72, 0.9, kNoise( p * vec2( 1.0, 70.0 ) + kNoise( p, vec2( T ) ) * 3.0, vec2( T, T * 70.0 ) ) ); return vec4( vec3( 0.9 + a * 0.2 ), 0.75 + a * 0.6 + s * 0.8 ); }`
  }
};
// Queue a temporary half-float height map first so the two retained maps can pack half-scale albedo and roughness in A and normal XY, height and local relief in B.
function bakeFloorMaterial(baker, material, resolution) {
  const grainShaderSource = `const float T = ${material.n.toFixed(1)};
${material.glsl}`;
  const heightUniforms = {
    tH: {
      value: baker.add({
        w: resolution,
        h: resolution,
        repeat: true,
        half: true,
        frag: `${grainShaderSource}
void main() { outColor = vec4( hgt( vUv * T ) ); }`
      }, true).texture
    }
  };
  const albedoRoughnessTarget = baker.add({
    w: resolution,
    h: resolution,
    repeat: true,
    aniso: 16,
    uniforms: heightUniforms,
    frag: `uniform sampler2D tH;
${grainShaderSource}
void main() { outColor = clamp( alb( vUv * T, texture( tH, vUv ).r ) * 0.5, 0.0, 1.0 ); }`
  });
  const normalHeightTarget = baker.add({
    w: resolution,
    h: resolution,
    repeat: true,
    aniso: 16,
    uniforms: heightUniforms,
    frag: `
      uniform sampler2D tH; const float E = ${(1 / resolution).toFixed(7)};
      float h( float x, float y ) { return texture( tH, vUv + vec2( x, y ) * E ).r; }
      void main() {
        // Slope in units where 1 texel sideways = 1: about right for a relief of a few millimetres.
        vec3 n = normalize( vec3( -( h( 1.0, 0.0 ) - h( -1.0, 0.0 ) ) * 1.6, -( h( 0.0, 1.0 ) - h( 0.0, -1.0 ) ) * 1.6, 1.0 ) );
        float c = h( 0.0, 0.0 ), around = ( h( 3.0, 0.0 ) + h( -3.0, 0.0 ) + h( 0.0, 3.0 ) + h( 0.0, -3.0 ) ) * 0.25;
        outColor = vec4( n.xy * 0.5 + 0.5, c, clamp( 0.75 + ( c - around ) * 0.9, 0.0, 1.0 ) );
      }`
  });
  return {
    a: albedoRoughnessTarget,
    b: normalHeightTarget
  };
}
// Pack scuffs, chalk, combined gum and oil stains, and scaled distance to cracks into the RGBA channels of a repeating texture.
function bakeScuffs(baker, resolution) {
  return baker.add({
    w: resolution,
    h: resolution,
    repeat: true,
    aniso: 16,
    frag: `
      // Distance-like measure to a random bent streak in each cell.
      float strokes( vec2 p, float n, float seed, float len, float wid ) {
        vec2 q = p * n, i = floor( q ); float s = 0.0;
        for ( int y = -K_ONE; y <= K_ONE; y++ ) for ( int x = -K_ONE; x <= K_ONE; x++ ) {
          vec2 id = mod( i + vec2( x, y ), n ); vec3 h = kHash3( id + seed ); if ( kHash( id + seed + 5.0 ) > 0.62 ) continue;
          vec2 c = q - ( i + vec2( x, y ) + 0.2 + h.xy * 0.6 ); float a = h.z * 6.2831, cs = cos( a ), sn = sin( a ); c = mat2( cs, sn, -sn, cs ) * c;
          c.y += c.x * c.x * ( h.x - 0.5 ) * 0.9;
          float L = len * ( 0.5 + h.y ), W = wid * ( 0.6 + h.x );
          float m = smoothstep( W, W * 0.6, abs( c.y ) ) * smoothstep( L, L * 0.35, abs( c.x ) );
          m *= smoothstep( 0.25, 0.75, kNoise( vec2( c.x * 6.0 + h.x * 40.0, c.y * 90.0 + h.y * 70.0 ) ) );
          s = max( s, m * ( 0.4 + 0.6 * h.z ) );
        }
        return s;
      }
      void main() {
        vec2 p = vUv;
        float scuff = max( strokes( p, 7.0, 1.0, 0.62, 0.030 ), strokes( p, 11.0, 7.0, 0.55, 0.022 ) * 0.7 ) * 0.75;
        float chalk = strokes( p, 6.0, 21.0, 0.44, 0.05 ) * 0.7 + smoothstep( 0.58, 0.86, kFbm( p * 10.0, vec2( 10.0 ), 6 ) ) * 0.6;
        vec4 g = kVoro( p * 22.0, vec2( 22.0 ), 0.9 ); float gum = step( 0.93, kHash( g.zw + 2.0 ) ) * smoothstep( 0.17, 0.12, g.x + kNoise( p * 90.0, vec2( 90.0 ) ) * 0.05 );
        vec4 o = kVoro( p * 5.0, vec2( 5.0 ), 0.9 ); float oil = step( 0.62, kHash( o.zw + 4.0 ) ) * smoothstep( 0.42, 0.10, o.x + ( kFbm( p * 20.0, vec2( 20.0 ), 4 ) - 0.5 ) * 0.5 );
        // Cracks: Voronoi borders bent by noise, most of them erased.
        vec2 w = p * 4.0 + ( vec2( kFbm( p * 8.0, vec2( 8.0 ), 5 ), kFbm( p * 8.0 + 31.0, vec2( 8.0 ), 5 ) ) - 0.5 ) * 0.7;
        float e1 = kVoroEdge( w, vec2( 4.0 ), 1.0 ) * 2.0, keep = smoothstep( 0.44, 0.58, kFbm( p * 3.0 + 5.0, vec2( 3.0 ), 3 ) );
        vec2 w2 = p * 15.0 + ( vec2( kFbm( p * 24.0, vec2( 24.0 ), 4 ), kFbm( p * 24.0 + 9.0, vec2( 24.0 ), 4 ) ) - 0.5 ) * 0.8;
        float e2 = kVoroEdge( w2, vec2( 15.0 ), 1.0 ) * 0.533, keep2 = smoothstep( 0.62, 0.74, kFbm( p * 4.0 + 1.7, vec2( 4.0 ), 3 ) );
        float d = min( e1 + ( 1.0 - keep ) * 0.2, e2 + ( 1.0 - keep2 ) * 0.2 );
        outColor = vec4( scuff, chalk, clamp( gum + oil * 0.55, 0.0, 1.0 ), clamp( d / 0.06, 0.0, 1.0 ) );
      }`
  });
}
// Offset the aspect-corrected noise field by the seed to vary water coverage, wear, base tone and crack width across the 48 by 36 meter repeat.
function bakePuddles(baker, width, height, seed) {
  return baker.add({
    w: width,
    h: height,
    aniso: 4,
    repeat: true,
    uniforms: {
      uSeed: {
        value: seed
      },
      uAsp: {
        value: width / height
      }
    },
    frag: `
      uniform float uSeed, uAsp;
      void main() {
        vec2 p = vec2( vUv.x * uAsp, vUv.y ) * 5.0 + uSeed * 3.71; vec2 far = vec2( 1e5 );
        vec2 q = p + ( vec2( kFbm( p * 1.3, far, 4 ), kFbm( p * 1.3 + 40.0, far, 4 ) ) - 0.5 ) * 1.4;
        outColor = vec4( kFbm( q * 1.1, far, 5 ), kFbm( p * 2.3 + 11.0, far, 5 ), kFbm( p * 0.8 + 23.0, far, 5 ), kFbm( q * 3.0 + 57.0, far, 5 ) );
      }`
  });
}
// Map reflected clip coordinates into texture space before the mirror camera projection is modified for oblique clipping.
const reflectionBias = new Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
const maxMirrorDepth = 14;
const mirrorVertexShader = "in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }";
// Reflect the camera across y = 0 and clip at the floor, then clamp the reflected color and reconstruct heights at one quarter of the mirror width and height for blur.
class FloorReflection {
  constructor(maxSize = 1400) {
    this.most = maxSize;
    this.depth = new DepthTexture(4, 4, UnsignedIntType);
    this.depth.minFilter = this.depth.magFilter = NearestFilter;
    this.raw = new WebGLRenderTarget(4, 4, {
      type: HalfFloatType,
      depthTexture: this.depth,
      minFilter: NearestFilter,
      magFilter: NearestFilter
    });
    this.target = new WebGLRenderTarget(4, 4, {
      type: HalfFloatType,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter
    });
    this.target.texture.name = "mirror";
    this.camera.matrixAutoUpdate = true;
    this.heights = new WebGLRenderTarget(4, 4, {
      type: HalfFloatType,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter
    });
    this.heights.texture.name = "mirror heights";
    this.cleanMat = new RawShaderMaterial({
      glslVersion: GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tRaw: {
          value: this.raw.texture
        }
      },
      vertexShader: mirrorVertexShader,
      fragmentShader: "precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D tRaw; void main() { vec3 c = texture( tRaw, vUv ).rgb; o = vec4( c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0 ? min( c, vec3( 14.0 ) ) : vec3( 0.0 ), 1.0 ); }"
    });
    this.heightMat = new RawShaderMaterial({
      glslVersion: GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tZ: {
          value: this.depth
        },
        uInv: {
          value: this.inverse
        },
        uPx: {
          value: new Vector2()
        }
      },
      vertexShader: mirrorVertexShader,
      fragmentShader: `precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 o; uniform sampler2D tZ; uniform mat4 uInv; uniform vec2 uPx;
        float h( vec2 d ) { vec2 uv = vUv + d * uPx; vec4 q = uInv * vec4( uv * 2.0 - 1.0, texture( tZ, uv ).r * 2.0 - 1.0, 1.0 ); float y = q.y / q.w; return y < 0.0 ? ${maxMirrorDepth.toFixed(1)} : min( y, ${maxMirrorDepth.toFixed(1)} ); }
        void main() { o = vec4( ( h( vec2( -1.0, -1.0 ) ) + h( vec2( 1.0, -1.0 ) ) + h( vec2( -1.0, 1.0 ) ) + h( vec2( 1.0, 1.0 ) ) ) * 0.25 ); }`
    });
    const fullscreenTriangle = new BufferGeometry();
    fullscreenTriangle.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new Mesh(fullscreenTriangle, this.cleanMat);
    this.quad.frustumCulled = false;
    this.pass.add(this.quad);
    this.pass.matrixWorldAutoUpdate = false;
  }
  target;
  depth;
  raw;
  heights;
  camera = new PerspectiveCamera();
  matrix = new Matrix4();
  inverse = new Matrix4();
  plane = new Plane();
  q = new Vector4();
  clip = new Vector4();
  dir = new Vector3();
  look = new Vector3();
  pass = new Scene();
  passCam = new Camera();
  quad;
  cleanMat;
  heightMat;
  empty = false;
  aim(camera) {
    const mirrorCamera = this.camera;
    camera.updateMatrixWorld();
    camera.getWorldPosition(mirrorCamera.position);
    camera.getWorldDirection(this.dir);
    this.look.copy(mirrorCamera.position).add(this.dir);
    mirrorCamera.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    mirrorCamera.position.y *= -1;
    this.look.y *= -1;
    mirrorCamera.up.y *= -1;
    mirrorCamera.lookAt(this.look);
    mirrorCamera.near = camera.near;
    mirrorCamera.far = camera.far;
    mirrorCamera.updateMatrixWorld();
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCamera.projectionMatrix.elements[8] *= -1;
    this.matrix.copy(reflectionBias).multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);
    this.plane.normal.set(0, 1, 0);
    this.plane.constant = .01;
    this.plane.applyMatrix4(mirrorCamera.matrixWorldInverse);
    const projectionElements = mirrorCamera.projectionMatrix.elements;
    this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant);
    this.q.set((Math.sign(this.clip.x) + projectionElements[8]) / projectionElements[0], (Math.sign(this.clip.y) + projectionElements[9]) / projectionElements[5], -1, (1 + projectionElements[10]) / projectionElements[14]);
    this.clip.multiplyScalar(2 / this.clip.dot(this.q));
    projectionElements[2] = this.clip.x;
    projectionElements[6] = this.clip.y;
    projectionElements[10] = this.clip.z + 1;
    projectionElements[14] = this.clip.w;
    mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
    this.inverse.multiplyMatrices(mirrorCamera.matrixWorld, mirrorCamera.projectionMatrixInverse);
  }
  render(renderer, scene) {
    const resolutionScale = Math.min(.5, this.most / sharedSceneUniforms.uResolution.value.x);
    const widthPx = Math.max(2, Math.round(sharedSceneUniforms.uResolution.value.x * resolutionScale));
    const heightPx = Math.max(2, Math.round(sharedSceneUniforms.uResolution.value.y * resolutionScale));
    if (this.target.width !== widthPx || this.target.height !== heightPx) {
      this.raw.setSize(widthPx, heightPx);
      this.target.setSize(widthPx, heightPx);
      this.heights.setSize(Math.ceil(widthPx / 4), Math.ceil(heightPx / 4));
      this.heightMat.uniforms.uPx.value.set(1 / widthPx, 1 / heightPx);
      this.empty = false;
    }
    const previousTarget = renderer.getRenderTarget();
    if (!(sharedSceneUniforms.uMirrors.value > 0)) {
      if (!this.empty) {
        renderer.setRenderTarget(this.raw);
        renderer.clear();
        renderer.setRenderTarget(previousTarget);
      }
      this.empty = true;
      return;
    }
    this.empty = false;
    const previousShadowAutoUpdate = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.raw);
    renderer.clear();
    renderer.render(scene, this.camera);
    this.quad.material = this.cleanMat;
    renderer.setRenderTarget(this.target);
    renderer.render(this.pass, this.passCam);
    this.quad.material = this.heightMat;
    renderer.setRenderTarget(this.heights);
    renderer.render(this.pass, this.passCam);
    renderer.setRenderTarget(previousTarget);
    renderer.shadowMap.autoUpdate = previousShadowAutoUpdate;
  }
  dispose() {
    this.depth.dispose();
    this.raw.dispose();
    this.target.dispose();
    this.heights.dispose();
    this.quad.geometry.dispose();
    this.cleanMat.dispose();
    this.heightMat.dispose();
  }
}
// Send unpremultiplied RGBA to the paint shader, using transparent black for missing paint and full opacity for a bare color.
const paintVector = paint => {
  if (paint === undefined) {
    return new Vector4(0, 0, 0, 0);
  }
  const paintLayer = typeof paint == "object" && "alpha" in paint ? paint : {
    color: paint,
    alpha: 1
  };
  const color = newColor(paintLayer.color);
  return new Vector4(color.r, color.g, color.b, paintLayer.alpha);
};
// Choose seam and cell variation code for planks, tiles, slabs, plates or panels, leaving the shader defaults intact for a continuous surface.
const floorLayoutsGLSL = {
  none: "",
  planks: `
    float row = floor( P.y / uLay.y ), cx = P.x / uLay.x + kHash( row * 1.7 + 3.0 ) * 5.0; vec2 id = vec2( floor( cx ), row );
    fGap = max( kPulse( P.y / uLay.y, uLay.z / uLay.y, fw.y / uLay.y ), kPulse( cx, uLay.z * 0.7 / uLay.x, fw.x / uLay.x ) );
    fCell = kHash3( id + 0.5 ); fOff = fCell.xy * 9.0; fTilt = vec2( 0.0, fCell.z - 0.5 ) * 0.012;`,
  tiles: `
    vec2 c = P / uLay.xy, id = floor( c ); fGap = max( kPulse( c.x, uLay.z / uLay.x, fw.x / uLay.x ), kPulse( c.y, uLay.z / uLay.y, fw.y / uLay.y ) );
    fCell = kHash3( id + 0.5 ); fOff = fCell.xy * 5.0; fTilt = ( fCell.yz - 0.5 ) * 0.022;`,
  slabs: `
    float row = floor( P.y / uLay.y ), wob = kHash( row + 2.0 ), cx = P.x / uLay.x + wob * 7.0; cx += sin( cx * 2.1 + wob * 20.0 ) * 0.16; vec2 id = vec2( floor( cx ), row );
    vec2 jag = vec2( kNoise( P * 6.0 ), kNoise( P * 6.0 + 40.0 ) ) * 0.012;
    fGap = max( kPulse( ( P.y + jag.x ) / uLay.y, uLay.z / uLay.y, fw.y / uLay.y ), kPulse( cx + jag.y / uLay.x, uLay.z / uLay.x, fw.x / uLay.x ) );
    fCell = kHash3( id + 0.5 ); fOff = fCell.xy * 7.0; fTilt = ( fCell.yz - 0.5 ) * 0.03;`,
  plates: `
    vec2 c = P / uLay.xy; c.x += 0.5 * mod( floor( c.y ), 2.0 ); vec2 id = floor( c ), f = fract( c );
    fGap = max( kPulse( c.x, uLay.z / uLay.x, fw.x / uLay.x ), kPulse( c.y, uLay.z / uLay.y, fw.y / uLay.y ) );
    fCell = kHash3( id + 0.5 ); fTilt = ( fCell.yz - 0.5 ) * 0.02;
    vec2 m = min( f, 1.0 - f ) * uLay.xy; float d = min( length( vec2( m.x - 0.06, ( fract( P.y / 0.2 ) - 0.5 ) * 0.2 ) ), length( vec2( m.y - 0.06, ( fract( P.x / 0.2 ) - 0.5 ) * 0.2 ) ) );
    fRivet = 1.0 - smoothstep( 0.011, 0.011 + max( 0.005, foot ), d );`,
  panels: `
    vec2 c = P / uLay.xy + vec2( 0.5, 0.0 ), id = floor( c ); fGap = max( kLine( ( fract( c.x + 0.5 ) - 0.5 ) * uLay.x, uLay.z, fw.x ), kLine( ( fract( c.y + 0.5 ) - 0.5 ) * uLay.y, uLay.z, fw.y ) );
    fCell = kHash3( id + 0.5 ); fTilt = ( fCell.yz - 0.5 ) * 0.006;`
};
const floorFloat = distance => distance.toFixed(4);
// Use the simulation dimensions in meters to four decimal places and project the pixel footprint onto each marking normal for antialiasing.
const courtMarksGLSL = `
  const float HL = ${floorFloat(courtDimensions.halfLength)}, HW = ${floorFloat(courtDimensions.halfWidth)}, HX = ${floorFloat(courtDimensions.hoopX)}, AR = ${floorFloat(courtDimensions.arcR)}, KW = ${floorFloat(courtDimensions.keyHalfW)}, FT = ${floorFloat(courtDimensions.halfLength - courtDimensions.keyLength)}, FR = ${floorFloat(courtDimensions.ftR)}, CR = ${floorFloat(courtDimensions.centerR)};
  // Pixel footprint along a direction on the ground.
  float fAlong( vec2 g ) { return max( abs( dot( g, dPx ) ) + abs( dot( g, dPy ) ), 1e-5 ); }`;
// Sample both grain maps at an explicit mip level, averaging two offsets along the longer pixel derivative when fine detail is enabled.
const muralGLSL = (width, height, uv, transform, enabled) => enabled ? `
    vec2 guv = ${uv}, gd = ${transform("gLong")} * 0.25; float gl = gLod + log2( length( ${transform("vec2( 1.0, 0.0 )")} ) );
    ${width} = ( textureLod( tGrainA, guv - gd, gl ) + textureLod( tGrainA, guv + gd, gl ) ) * 0.5; ${height} = ( textureLod( tGrainB, guv - gd, gl ) + textureLod( tGrainB, guv + gd, gl ) ) * 0.5;` : `
    vec2 guv = ${uv}; float gl = gLod + log2( length( ${transform("vec2( 1.0, 0.0 )")} ) );
    ${width} = textureLod( tGrainA, guv, gl ); ${height} = textureLod( tGrainB, guv, gl );`;
// Layer border, court, arc interior, key, center circle, optional mural and lines in world XZ, shifting the wider scoring stripe inward so its outer edge stays at the simulation radius.
const paintFloorGLSL = (layout, mural) => `
  vec2 P = vRlWorld.xz;
  dPx = dFdx( P ); dPy = dFdy( P );
  vec2 fw = max( abs( dPx ) + abs( dPy ), vec2( 1e-5 ) );
  float foot = max( fw.x, fw.y ), farK = smoothstep( 0.004, 0.03, foot );
  float fGap = 0.0, fRivet = 0.0; vec3 fCell = vec3( 0.5 ); vec2 fOff = vec2( 0.0 ), fTilt = vec2( 0.0 );
  { ${floorLayoutsGLSL[layout]} }

  /* ---- grain ---- */
  vec4 ga, gb; bool gX = dot( dPx, dPx ) > dot( dPy, dPy ); vec2 gLong = gX ? dPx : dPy, gShort = gX ? dPy : dPx;
  float gLod = log2( ${mural.fine ? "max( length( gShort ), length( gLong ) * 0.5 )" : "length( gLong ) * 0.95"} * float( textureSize( tGrainA, 0 ).x ) );
  { ${muralGLSL("ga", "gb", "( P + fOff ) * uTile", value => `( ${value} * uTile )`, mural.fine)} }
  vec2 gn = gb.xy * 2.0 - 1.0;
  ${mural.anti ? `{
    // A second, turned and stretched copy hides the repeat.
    const mat2 R = mat2( 0.7986, 0.6018, -0.6018, 0.7986 ); float s = uTile * 0.83, w = smoothstep( 0.36, 0.64, kNoise( P * 0.55 ) );
    vec4 a2, b2; ${muralGLSL("a2", "b2", "R * P * s + 0.37", value => `( R * ${value} * s )`, mural.fine)}
    ga = mix( ga, a2, w ); gb = mix( gb, b2, w ); gn = mix( gn, ( b2.xy * 2.0 - 1.0 ) * R, w );
  }` : ""}
  float h = gb.z; fH = h;
  vec2 mUv = P * uMacro.xy + uMacro.zw; vec4 mac = texture( tMacro, mUv );
  vec4 mk = textureGrad( tMarks, P * 0.125 + 0.21, dPx * 0.125, dPy * 0.125 );

  /* ---- bare ground ---- */
  vec3 bare = uBase * ga.rgb * 2.0 * ( 1.0 + ( fCell.x - 0.5 ) * 2.0 * uLay.w ) * ( 1.0 + ( mac.b - 0.5 ) * 2.0 * uTone );
  bare = mix( bare, bare * vec3( 1.06, 0.99, 0.90 ), smoothstep( 0.45, 0.75, mac.a ) * uTone * 1.5 );

  /* ---- paint ---- */
  float ax = abs( P.x ), az = abs( P.y ), sx = P.x < 0.0 ? -1.0 : 1.0;
  vec2 toHoop = vec2( ax - HX, P.y ), toFt = vec2( ax - FT, P.y );
  float rH = length( toHoop ), rF = length( toFt ), rC = length( P );
  vec2 gH = vec2( toHoop.x * sx, toHoop.y ) / max( rH, 1e-3 ), gF = vec2( toFt.x * sx, toFt.y ) / max( rF, 1e-3 ), gC = P / max( rC, 1e-3 );
  float inX = kStep( HL - ax, fw.x ), inZ = kStep( HW - az, fw.y ), inCourt = inX * inZ;
  float aArc = fAlong( gH ), aFt = fAlong( gF ), aC = fAlong( gC );
  float inArc = kStep( AR - rH, aArc ) * inCourt, inKey = kStep( KW - az, fw.y ) * kStep( ax - FT, fw.x ) * inX;
  float inBorder = kStep( HL + uLineK.y - ax, fw.x ) * kStep( HW + uLineK.y - az, fw.y ) * ( 1.0 - inCourt );
  vec4 pt = vec4( 0.0 );
  #define OVER( C, M ) { float k = C.a * ( M ); pt = vec4( C.rgb * k, k ) + pt * ( 1.0 - k ); }
  OVER( uPBorder, inBorder ) OVER( uPOut, inCourt ) OVER( uPIn, inArc ) OVER( uPKey, max( inKey, kStep( FR - rF, aFt ) * kStep( FT - ax, fw.x ) ) ) OVER( uPCircle, kStep( CR - rC, aC ) )
  vec3 mEdge = vec3( 0.0 );
  ${mural.mural ? `{
    vec2 uv = ( P - uMuralR.xy ) * uMuralR.zw; vec2 dx = dPx * uMuralR.zw, dy = dPy * uMuralR.zw;
    vec4 m = fMural( uv, dx, dy ); float k = m.a * uMuralK.x;
    k *= 1.0 - uMuralK.y * smoothstep( 0.35, 0.75, mac.g + ( 0.5 - h ) * 0.4 * ( 1.0 - farK ) );
    pt = vec4( m.rgb * k, k ) + pt * ( 1.0 - k );
    if ( uLightsOut > 0.003 ) {
      vec2 e = uMuralR.zw * max( 0.035, foot * 0.8 );
      vec4 a = fMural( uv + vec2( e.x, 0 ), dx, dy ), b = fMural( uv - vec2( e.x, 0 ), dx, dy ), c = fMural( uv + vec2( 0, e.y ), dx, dy ), d = fMural( uv - vec2( 0, e.y ), dx, dy );
      vec3 g = abs( a.rgb * a.a - b.rgb * b.a ) + abs( c.rgb * c.a - d.rgb * d.a ); float al = abs( a.a - b.a ) + abs( c.a - d.a );
      mEdge = vec3( smoothstep( 0.05, 0.40, max( max( g.r, g.g ), g.b ) + al * 0.35 ) ) * uMuralK.z;
    }
  }` : ""}
  // Lines. The outer edge of the arc is exactly COURT.arcR from the hoop.
  float LW = uLineK.x, hw = 0.5 * LW;
  float ln = kLine( az - HW, LW, fw.y ) * kStep( HL + hw - ax, fw.x );
  ln = max( ln, kLine( ax - HL, LW, fw.x ) * kStep( HW + hw - az, fw.y ) );
  ln = max( ln, kLine( P.x, LW, fw.x ) * inZ );
  ln = max( ln, kLine( rC - CR, LW, aC ) );
  // It decides between one point and two, so it is broader than the others, and on a bright floor it has a dark rim.
  float AW = LW * 1.6, arcD = rH - AR + 0.5 * AW, ink = kLine( arcD, AW + 0.10, aArc ) * inX; ln = max( ln, kLine( arcD, AW, aArc ) * inX );
  float kl = kLine( az - KW, LW, fw.y ) * kStep( ax - FT + hw, fw.x ) * inX;
  kl = max( kl, kLine( ax - FT, LW, fw.x ) * kStep( KW + hw - az, fw.y ) );
  float ang = atan( toFt.y, toFt.x ) * FR, dash = mix( kPulse( ang / 0.40 + 0.25, 0.5, aFt / 0.40 ), 0.5, smoothstep( 0.1, 0.4, aFt ) );
  kl = max( kl, kLine( rF - FR, LW, aFt ) * mix( dash, 1.0, kStep( FT - ax, fw.x ) ) );
  // Lane marks along the key, and the small arc under the ring.
  vec4 lx = ax - ( HL - vec4( 1.75, 2.75, 3.65, 4.55 ) ); float tick = kLine( lx.x, 0.12, fw.x ) + kLine( lx.y, 0.05, fw.x ) + kLine( lx.z, 0.05, fw.x ) + kLine( lx.w, 0.05, fw.x );
  kl = max( kl, tick * kStep( az - KW, fw.y ) * kStep( KW + 0.2 - az, fw.y ) );
  kl = max( kl, kLine( rH - 1.25, LW * 0.8, aArc ) * kStep( HX - ax, fw.x ) );

  // Paint leaves the high spots of the grain first, sooner where people run.
  float busy = 0.30 * exp( -rH * rH * 0.10 ) + 0.10 * exp( -rC * rC * 0.2 ), t = 0.5 + ( 0.5 - h ) * uWearK.w, s = mix( 0.13, 0.55, farK );
  float wA = uWearK.x * 1.3 - 0.3 + ( mac.g - 0.5 + busy ) * ( 0.25 + uWearK.x ), wB = uWearK.y * 1.3 - 0.3 + ( mac.g - 0.5 + busy ) * ( 0.25 + uWearK.y );
  float keepA = smoothstep( wA - s, wA + s, t ), keepB = smoothstep( wB - s, wB + s, t );
  vec3 gt = mix( vec3( 1.0 ), ga.rgb * 2.0, 0.55 );
  float cov = pt.a * keepA * ( 1.0 - fGap );
  diffuseColor.rgb = mix( bare, pt.rgb / max( pt.a, 1e-3 ) * gt * ( 1.0 + ( mac.b - 0.5 ) * uTone ), cov );
  float covL = max( ln, kl ) * keepB * ( 1.0 - fGap * 0.7 );
  diffuseColor.rgb *= 1.0 - 0.62 * ink * ( 1.0 - covL );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( uKeyLine, uLine, step( kl, ln ) ) * gt, covL );
  cov = max( cov, covL );
  diffuseColor.rgb = mix( diffuseColor.rgb, uGapC, fGap ); diffuseColor.rgb *= 1.0 + fRivet * 0.25;

  /* ---- a life of use ---- */
  float cr = mk.a * 0.06, cw = uMarkK.x * 0.011 * ( 0.3 + mac.a );
  float crack = uMarkK.x > 0.0 ? clamp( ( cw * 0.5 - cr ) / foot + 0.5, 0.0, 1.0 ) * min( 1.0, cw / foot ) : 0.0;
  diffuseColor.rgb *= 1.0 - 0.82 * crack - 0.10 * uMarkK.x * smoothstep( 0.03, 0.0, cr );
  diffuseColor.rgb *= 1.0 - mk.b * uMarkK.y * 0.55;
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 0.5, mk.r * uMarkK.z * ( 0.2 + mac.g * 0.8 ) * cov );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.62, 0.60, 0.57 ), mk.g * uMarkK.w * 0.42 * ( 0.4 + h ) );

  ${mural.wet ? `
  /* ---- water ---- */
  float mid = smoothstep( 1.05, 0.55, max( ax / HL, az / HW ) ), lv = mac.r + ( kNoise( P * 0.9 ) - 0.5 ) * 0.07 + ( kNoise( P * 3.7 ) - 0.5 ) * 0.022 - mid * uWater.z * 0.10;
  // Stones stand out of the shore only where a pixel is smaller than a stone; the shore itself is always at least two pixels wide.
  float shore = max( 0.02, fwidth( lv ) * 2.0 ); lv += ( 0.5 - h ) * 0.045 * smoothstep( 0.006, 0.002, foot ) + crack * 0.10;
  float th = mix( 0.80, 0.36, uWater.y ), pud = uWater.y > 0.0 ? smoothstep( th, th + shore, lv ) : 0.0, near = uWater.y > 0.0 ? smoothstep( th - 0.16, th, lv ) : 0.0;
  float damp = uWater.x * mix( 0.72, 1.0, near ) * mix( 1.0, 0.8 + 0.4 * mac.g, 0.5 ), film = damp * mix( 0.45, 1.0, smoothstep( 0.75, 0.3, h ) );
  diffuseColor.rgb *= ( 1.0 - 0.42 * damp ) * ( 1.0 - 0.45 * pud );
  float rough = uBaseR * ga.a * 2.0; rough = mix( rough, max( 0.34, uBaseR * 0.75 ), cov * 0.8 ); rough = mix( rough, 0.95, fGap ); rough = mix( rough, 0.5, mk.b * uMarkK.y * 0.6 );
  rough = mix( rough, 0.24, film * 0.9 ); rough = mix( rough, 0.02, pud );
  fRough = clamp( rough, 0.02, 1.0 ); fPud = pud;
  gn *= uBump * ( 1.0 - 0.6 * film ) * ( 1.0 - pud ) * mix( 1.0, 0.75, cov ); gn += fTilt * ( 1.0 - pud );
  if ( pud > 0.0 || film > 0.02 ) {
    vec2 q = P * 2.1; gn += ( vec2( kNoise( q + uTime * 0.21 ), kNoise( q + 31.0 - uTime * 0.17 ) ) - 0.5 ) * 0.016 * max( pud, film * 0.5 );
    ${mural.ripples ? `
    for ( int i = 0; i < 2; i++ ) {
      vec2 c = P * ( i == 0 ? 1.1 : 1.7 ) + float( i ) * 9.0, id = floor( c ); vec3 r = kHash3( id + 0.5 ); float per = 1.4 + r.z * 2.2, tm = uTime / per + r.x, n = floor( tm ), a = fract( tm );
      vec2 o = c - id - 0.25 - 0.5 * kHash2( id + n * 7.0 ); float d = length( o ), rad = a * 0.42, ring = sin( ( d - rad ) * 46.0 ) * smoothstep( 0.075, 0.0, abs( d - rad ) ) * ( 1.0 - a ) * ( 1.0 - a );
      gn += o / max( d, 1e-3 ) * ring * 0.10 * uWater.w * max( pud, film * 0.4 ) * step( kHash( id + n ), 0.75 );
    }` : ""}
  }
  ` : `
  /* ---- dry ---- */
  float rough = uBaseR * ga.a * 2.0; rough = mix( rough, max( 0.34, uBaseR * 0.75 ), cov * 0.8 ); rough = mix( rough, 0.95, fGap ); rough = mix( rough, 0.5, mk.b * uMarkK.y * 0.6 );
  const float pud = 0.0; fRough = clamp( rough, 0.02, 1.0 ); fPud = 0.0;
  gn *= uBump * mix( 1.0, 0.75, cov ); gn += fTilt;
  `}
  fN = normalize( vec3( gn.x, 1.0, gn.y ) );
  diffuseColor.rgb *= mix( 1.0, gb.a * 1.25, 0.5 * ( 1.0 - pud ) );
  // Baked lamp pools and occlusion. Feet of walls and crowds also darken the paint itself, or things seem to hover.
  vec2 lUv = ( vRlWorld.xz - uLightR.xy ) * uLightR.zw; vec4 lm = texture( tLight, lUv );
  { vec2 e = abs( lUv - 0.5 ); lm.rgb *= 1.0 - smoothstep( 0.44, 0.5, max( e.x, e.y ) ); }
  diffuseColor.rgb *= mix( 1.0, lm.a, 0.6 );

  /* ---- LIGHTS OUT: every line is a tube of light ---- */
  fEmit = vec3( 0.0 ); fGlow = vec3( 0.0 );
  if ( uLightsOut > 0.003 ) {
    float d = max( abs( az - HW ), ax - HL ); d = min( d, max( abs( ax - HL ), az - HW ) ); d = min( d, max( abs( P.x ), az - HW ) );
    d = min( d, abs( rC - CR ) ); d = min( d, max( abs( rH - AR ), ax - HL ) ); d = min( d, max( abs( az - KW ), max( FT - ax, ax - HL ) ) );
    d = min( d, max( abs( ax - FT ), az - KW ) ); d = min( d, max( abs( rF - FR ), ax - FT ) );
    float wave = fract( uTime * 0.42 - rC * 0.052 ), pulse = exp( -wave * 7.0 ) + 0.4 * exp( -fract( wave + 0.12 ) * 16.0 );
    float core = max( ln, kl ) * ( 0.55 + 0.45 * keepB ), halo = exp( -max( d, 0.0 ) * 9.0 ) * 0.20 + exp( -max( d, 0.0 ) * 2.4 ) * 0.045;
    vec3 hot = mix( uLightsColor, vec3( 1.0 ), 0.12 + 0.35 * pulse );
    fGlow += ( hot * core * ( 1.7 + 3.4 * pulse ) + uLightsColor * halo * ( 0.7 + 1.2 * pulse ) * ( 0.6 + 0.8 * h ) + uLightsColor * mEdge * ( 0.5 + 1.4 * pulse ) ) * uLightsOut * uLineK.z;
  }
  ${mural.extra}`;
// Generate seven staggered mirror samples with normalized Gaussian weights and scale their offsets by the reflection spread in the shader.
const mirrorKernelGLSL = (() => {
  const items = [-3, -2, -1, 0, 1, 2, 3].map(item => ({
    x: (item % 2 ? .6 : -.6) * (item / 3),
    y: item / 3,
    w: Math.exp(-((item / 3) ** 2) * 2.2)
  }));
  const value = items.reduce((first, second) => first + second.w, 0);
  return items.map(point => `R += textureLod( tMirror, uv + sp * vec2( ${floorFloat(point.x)}, ${floorFloat(point.y)} ), lod ).rgb * ${floorFloat(point.w / value)};`).join(`
    `);
})();
const sampleProbeGLSL = "fProbe( reflect( -Vw, fN ), fRough )";
// Intersect the reflected ray with the probe box and sample the environment from the probe center at a roughness-dependent mip, returning black without an environment map.
const reflectionGLSL = `
  #ifdef USE_ENVMAP
  vec3 fProbe( vec3 r, float rough ) {
    vec3 lo = ( uBoxA - vRlWorld ) / r, hi = ( uBoxB - vRlWorld ) / r, tt = max( lo, hi ); float tb = min( tt.x, min( tt.y, tt.z ) );
    return textureLod( envMap, envMapRotation * ( vRlWorld + r * tb - uBoxC ), roughnessToMip( max( rough, 0.12 ) ) ).rgb * envMapIntensity * 1.4;
  }
  #else
  #define fProbe( r, rough ) vec3( 0.0 )
  #endif`;
// Blend height-blurred planar reflections with the box-projected probe as mirrors fade, apply the Fresnel weight and add line glow last.
const floorLightingGLSL = material => `
  {
    vec3 Vw = normalize( cameraPosition - vRlWorld ); float nv = saturate( dot( fN, Vw ) );
    float smooth1 = 1.0 - fRough, m = smooth1 * sqrt( smooth1 ) * uRefl.x, fr = 0.045 + 0.955 * pow( 1.0 - nv, 5.0 / uRefl.z );
    vec3 R = vec3( 0.0 );
    ${material ? `
    if ( uMirrors > 0.0 ) {
    vec4 mc = uMirrorM * vec4( vRlWorld, 1.0 ); vec2 uv = mc.xy / mc.w;
    float dist = length( cameraPosition - vRlWorld );
    // How high is the thing we see in the mirror? Higher means blurrier.
    vec4 q = uMirrorI * vec4( uv * 2.0 - 1.0, texture( tMirrorZ, uv ).r * 2.0 - 1.0, 1.0 ); float up = q.y / q.w; up = up < 0.0 ? ${floorFloat(maxMirrorDepth)} : min( up, ${floorFloat(maxMirrorDepth)} );
    // Shoes and shins keep their own outline. Higher up use the average of the neighbourhood, or blur would stop at every edge.
    up = mix( up, textureLod( tMirrorH, uv, 3.6 ).r, smoothstep( 0.8, 3.0, up ) );
    float blur = ( fRough * 0.9 + uRefl.y * 0.35 ) * ( 0.12 + min( up, 9.0 ) * 0.30 ) * ( 1.0 - 0.7 * fPud ), grow = 26.0 / max( dist, 6.0 );
    uv += fN.xz * vec2( 0.42, 0.75 ) * grow * 0.10 * ( 0.35 + min( up, 4.0 ) * 0.25 );
    vec2 sp = vec2( blur * ( 0.0045 + 0.006 * max( up - 5.0, 0.0 ) ), blur * mix( 0.021 + 0.11 * uLineK.w, 0.021, fPud ) ) * grow; float lod = log2( 1.0 + sp.x * float( textureSize( tMirror, 0 ).x ) * 1.3 );
    ${mirrorKernelGLSL}
    }
    if ( uMirrors < 1.0 ) R = mix( ${sampleProbeGLSL}, R, uMirrors );` : `R = ${sampleProbeGLSL};`}
    float k = saturate( m * fr );
    outgoingLight = outgoingLight * ( 1.0 - k ) + R * k;
  }
  outgoingLight += fGlow;`;
// Bind the venue paint and surface maps to a horizontal plane, selecting the grain and mark resolutions by detail level and allocating a mirror only when quality allows and reflectivity is positive.
class CourtFloor {
  constructor(baker, spec, quality, seed = 1) {
    this.spec = spec;
    const surface = surfacesFloorMaterials[spec.surface];
    const layout = {
      ...surface.layout,
      ...spec.layout
    };
    const size = spec.size ?? [70, 56];
    const detailed = quality.detail > 0;
    const maps = bakeFloorMaterial(baker, surface, detailed ? 1024 : 512);
    const scuffs = bakeScuffs(baker, quality.detail > 1 ? 2048 : 1024);
    const puddlesMap = bakePuddles(baker, 1024, 768, seed);
    this.owned.push(maps.a, maps.b, scuffs, puddlesMap);
    const dampness = spec.damp ?? 0;
    const puddles = spec.puddles ?? 0;
    const smoothness = 1 - surface.rough;
    const reflectivity = spec.reflect ?? (dampness + puddles > .05 || smoothness > .4 ? 1 : 0);
    this.mirror = quality.reflections && reflectivity > 0 ? new FloorReflection([1400, 1400, 2048, 2560][quality.detail]) : null;
    const mural = spec.mural;
    const muralSizeMeters = mural?.area ?? [courtDimensions.halfLength * 2 + 2, courtDimensions.halfWidth * 2 + 2];
    let muralTexture = null;
    if (mural) {
      const value4 = Math.min(4096, mural.px ?? 4096) * (quality.detail === 0 ? .5 : 1);
      const ratio = value4 / muralSizeMeters[0];
      muralTexture = new CanvasTexture(paintCanvas(value4, muralSizeMeters[1] * ratio, (x, y, z) => {
        x.setTransform(ratio / 100, 0, 0, ratio / 100, y / 2, z / 2);
        x.lineJoin = "round";
        x.lineCap = "round";
        mural.draw(x);
      }));
      muralTexture.premultiplyAlpha = true;
      muralTexture.colorSpace = NoColorSpace;
      muralTexture.flipY = false;
      muralTexture.anisotropy = 16;
      this.owned.push(muralTexture);
    }
    const colorUniform = (first, second) => ({
      value: newColor(first ?? second)
    });
    const paint = spec.paint ?? {};
    const lineColor = paint.lines ?? "#efe9dc";
    const probeBox = spec.box ?? {
      min: [-19, 0, -15],
      max: [19, 11, 19],
      at: [0, 2.6, 0]
    };
    this.uniforms = {
      tGrainA: {
        value: maps.a.texture
      },
      tGrainB: {
        value: maps.b.texture
      },
      tMarks: {
        value: scuffs.texture
      },
      tMacro: {
        value: puddlesMap.texture
      },
      tMural: {
        value: muralTexture
      },
      tLight: {
        value: null
      },
      uLightR: {
        value: new Vector4(0, 0, 1, 1)
      },
      uTile: {
        value: 1 / surface.tile
      },
      uMacro: {
        value: new Vector4(1 / 48, 1 / 36, .5, .5)
      },
      uBase: colorUniform(spec.color, surface.color),
      uBaseR: {
        value: surface.rough
      },
      uBump: {
        value: surface.bump
      },
      uTone: {
        value: spec.tone ?? .25
      },
      uLay: {
        value: new Vector4(layout.size[0], layout.size[1], layout.gap, layout.vary)
      },
      uGapC: colorUniform(spec.layout?.gapColor, "#17151a"),
      uPKey: {
        value: paintVector(paint.key)
      },
      uPIn: {
        value: paintVector(paint.inside)
      },
      uPOut: {
        value: paintVector(paint.outside)
      },
      uPBorder: {
        value: paintVector(paint.border)
      },
      uPCircle: {
        value: paintVector(paint.circle)
      },
      uLine: {
        value: newColor(lineColor)
      },
      uKeyLine: {
        value: newColor(paint.keyLines ?? lineColor)
      },
      uLineK: {
        value: new Vector4(spec.lineWidth ?? .06, spec.borderWidth ?? 1.1, spec.glow ?? 1, spec.streak ?? .5)
      },
      uWearK: {
        value: new Vector4(spec.wear ?? .25, spec.lineWear ?? (spec.wear ?? .25) * .7, 0, surface.bite)
      },
      uMarkK: {
        value: new Vector4(spec.cracks ?? 0, spec.stains ?? .3, spec.scuffs ?? .4, spec.chalk ?? .15)
      },
      uWater: {
        value: new Vector4(dampness, puddles, spec.calm ?? .5, spec.ripples ?? 0)
      },
      uRefl: {
        value: new Vector4(reflectivity, spec.blur ?? .2, spec.fresnel ?? 1.7, spec.sheen ?? .35)
      },
      uMuralR: {
        value: new Vector4(-muralSizeMeters[0] / 2, -muralSizeMeters[1] / 2, 1 / muralSizeMeters[0], 1 / muralSizeMeters[1])
      },
      uMuralK: {
        value: new Vector3(mural?.opacity ?? 1, mural?.wear ?? 0, mural?.edges ?? .6)
      },
      tMirror: {
        value: this.mirror?.target.texture ?? null
      },
      tMirrorZ: {
        value: this.mirror?.depth ?? null
      },
      tMirrorH: {
        value: this.mirror?.heights.texture ?? null
      },
      uMirrors: sharedSceneUniforms.uMirrors,
      uMirrorM: {
        value: this.mirror?.matrix ?? new Matrix4()
      },
      uMirrorI: {
        value: this.mirror?.inverse ?? new Matrix4()
      },
      uBoxA: {
        value: new Vector3(...probeBox.min)
      },
      uBoxB: {
        value: new Vector3(...probeBox.max)
      },
      uBoxC: {
        value: new Vector3(...probeBox.at)
      },
      ...latticeUniforms,
      uTime: sharedSceneUniforms.uTime,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uLampLevel: bakedLightScale,
      ...spec.glsl?.uniforms
    };
    const hasMirror = !!this.mirror;
    const floorMaterial = createStageMaterial({
      paint: 0,
      roughness: surface.rough
    });
    const wet = dampness + puddles > 0;
    const fineDetail = quality.detail > 1;
    const shaderKey = `floor:${spec.surface}:${layout.kind}:${hasMirror}:${!!muralTexture}:${wet}:${fineDetail}:${(spec.ripples ?? 0) > 0}:${spec.glsl ? spec.glsl.body.length + (spec.glsl.head ?? "") : ""}`;
    modifyShader(floorMaterial, shaderKey, material => {
      Object.assign(material.uniforms, this.uniforms);
      patchSurfaceShader(material, false);
      material.fragmentShader = material.fragmentShader.replace(...appendChunk("common", `
          #define K_LATTICE
          uniform sampler2D tGrainA, tGrainB, tMarks, tMacro, tMural, tLight, tMirror, tMirrorH; uniform highp sampler2D tMirrorZ;
          uniform vec4 uLineK, uLay, uMacro, uPKey, uPIn, uPOut, uPBorder, uPCircle, uWearK, uMarkK, uWater, uRefl, uMuralR, uLightR;
          uniform vec3 uBase, uGapC, uLine, uKeyLine, uMuralK, uBoxA, uBoxB, uBoxC, uLightsColor; uniform float uTile, uBaseR, uBump, uTone, uTime, uLampLevel, uMirrors;
          uniform mat4 uMirrorM, uMirrorI;
          ${latticeNoiseGLSL}
          vec2 dPx, dPy; vec3 fN, fEmit, fGlow; float fRough, fPud, fH;
          ${courtMarksGLSL}
          vec4 fMural( vec2 uv, vec2 dx, vec2 dy ) {
            if ( uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ) return vec4( 0.0 );
            vec4 m = textureGrad( tMural, uv, dx, dy ); vec3 c = m.rgb / max( m.a, 0.004 );
            return vec4( mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) ), m.a );
          }
          ${spec.glsl?.head ?? ""}`)).replace(...appendChunk("color_fragment", paintFloorGLSL(layout.kind, {
        mural: !!muralTexture,
        anti: layout.kind === "none" || layout.kind === "panels",
        wet,
        fine: fineDetail,
        ripples: (spec.ripples ?? 0) > 0,
        extra: spec.glsl?.body ?? ""
      }))).replace(...appendChunk("envmap_physical_pars_fragment", reflectionGLSL)).replace(...appendChunk("roughnessmap_fragment", "roughnessFactor = max( fRough, 0.16 );")).replace(...appendChunk("normal_fragment_maps", "normal = normalize( ( viewMatrix * vec4( fN, 0.0 ) ).xyz );")).replace(...appendChunk("emissivemap_fragment", `
          float fLo = clamp( uLightsOut * 1.7 - 0.7 * smoothstep( -26.0, 26.0, vRlWorld.x ), 0.0, 1.0 );
          totalEmissiveRadiance += diffuseColor.rgb * lm.rgb * lm.rgb * ${bakedLightRange.toFixed(1)} * uLampLevel * ( 1.0 - 0.98 * fLo ) * mix( 0.55, 1.0, fN.y * fN.y ) + fEmit;`)).replace(...appendChunk("lights_fragment_maps", "irradiance *= lm.a; iblIrradiance *= lm.a; radiance *= 0.0;")).replace("#include <opaque_fragment>", `outgoingLight -= reflectedLight.directSpecular * ( 1.0 - uRefl.w );
${floorLightingGLSL(hasMirror)}
#include <opaque_fragment>`);
    });
    this.mesh = new Mesh(new PlaneGeometry(size[0], size[1]).rotateX(-Math.PI / 2), floorMaterial);
    this.mesh.name = "floor";
    this.mesh.receiveShadow = true;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.renderOrder = 870;
    this.owned.push(this.mesh.geometry, floorMaterial);
    this.setLight(null);
  }
  mesh;
  mirror;
  uniforms;
  owned = [];
  lightTex = null;
  setLight(grid, strength = .85) {
    const widthPx = grid ? 224 : 1;
    const heightPx = grid ? 168 : 1;
    const lightPixels = grid ? grid.floor(-28, -21, 28, 21, widthPx, heightPx, strength) : new Uint8Array([0, 0, 0, 255]);
    this.lightTex?.dispose();
    const lightTexture = new DataTexture(lightPixels, widthPx, heightPx, RGBAFormat);
    lightTexture.minFilter = lightTexture.magFilter = LinearFilter;
    lightTexture.needsUpdate = true;
    this.lightTex = lightTexture;
    this.uniforms.tLight.value = lightTexture;
    this.uniforms.uLightR.value.set(-28, -21, 1 / 56, 1 / 42);
  }
  dispose() {
    for (const item of this.owned) {
      item.dispose();
    }
    this.lightTex?.dispose();
    this.mirror?.dispose();
  }
}

export { CourtFloor }
