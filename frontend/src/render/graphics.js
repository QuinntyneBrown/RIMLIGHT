// Game-specific lighting, passes, shaders and graphics wrapper. See issues 040.

import { AdditiveBlending, BufferAttribute, BufferGeometry, Camera, Color, DataTexture, DirectionalLight, Fog, GLSL3, Group, HalfFloatType, HemisphereLight, MathUtils, Mesh, NoBlending, NoToneMapping, NormalBlending, Object3D, OrthographicCamera, PCFShadowMap, PerspectiveCamera, RGBAFormat, RGBFormat, RawShaderMaterial, Scene, ShaderChunk, ShaderMaterial, UnsignedByteType, UnsignedInt101111Type, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer } from 'three'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import { SMAABlendShader } from 'three/addons/shaders/SMAAShader.js'
import posterSheetGLSL from '../shaders/posterSheetGLSL.glsl?raw'
import qualityPresets from '../data/render/graphics/qualityPresets.json' with {type:'json'}
import finishGLSL from '../shaders/finishGLSL.glsl?raw'
import luminanceFragment from '../shaders/luminanceFragment.glsl?raw'

// Keep the shader arrays and CPU offsets in the same order with std140 strides of 8, 12, 12 and 16 floats for directional, hemisphere, point and spot lights.
const lightBlockLayout = [["NUM_DIR_LIGHTS", "DirectionalLight", "directionalLights", 8], ["NUM_HEMI_LIGHTS", "HemisphereLight", "hemisphereLights", 12], ["NUM_POINT_LIGHTS", "PointLight", "pointLights", 12], ["NUM_SPOT_LIGHTS", "SpotLight", "spotLights", 16]];
// Reserve 16 floats for a matrix and eight for padded shadow parameters per casting directional light, with all matrices packed before the parameter array.
const floatsPerDirectionalShadow = 24;
const lightBlockBinding = 0;
// Patch the expected Three.js declarations once at module load, reserving six vec4 slots per directional shadow so both blocks share a buffer and rejecting missing declarations on a version mismatch or second call.
function patchLightUniformBlocks() {
  const shaderChunks = ShaderChunk;
  let chunkSource = shaderChunks.lights_pars_begin;
  const replaceRequiredDeclaration = (first, second = "") => {
    if (!chunkSource.includes(first)) {
      throw new Error(`three.js declares its lights in another way now: ${first}`);
    }
    chunkSource = chunkSource.replace(first, second);
  };
  replaceRequiredDeclaration("uniform vec3 ambientLightColor;");
  for (const [item, item2, item3] of lightBlockLayout) {
    replaceRequiredDeclaration(`uniform ${item2} ${item3}[ ${item} ];`);
  }
  shaderChunks.lights_pars_begin = `${chunkSource}
layout( std140 ) uniform LightBlock {
	#if NUM_DIR_LIGHT_SHADOWS > 0
		vec4 lbShadows[ NUM_DIR_LIGHT_SHADOWS * ${floatsPerDirectionalShadow / 4} ];
	#endif
	vec4 lbAmbient;
${lightBlockLayout.map(([item5, item6, item7]) => `	#if ${item5} > 0
		${item6} lb_${item7}[ ${item5} ];
	#endif`).join(`
`)}
};
#define ambientLightColor lbAmbient.rgb
${lightBlockLayout.map(([,, item5]) => `#define ${item5} lb_${item5}`).join(`
`)}
`;
  const shadowBlockSource = `layout( std140 ) uniform ShadowBlock {
			mat4 lb_directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
			DirectionalLightShadow lb_directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
		};
		#define directionalShadowMatrix lb_directionalShadowMatrix
		#define directionalLightShadows lb_directionalLightShadows`;
  for (const item4 of ["shadowmap_pars_vertex", "shadowmap_pars_fragment"]) {
    chunkSource = shaderChunks[item4];
    if (item4 === "shadowmap_pars_vertex") {
      replaceRequiredDeclaration("uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];");
    }
    replaceRequiredDeclaration("uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];", shadowBlockSource);
    shaderChunks[item4] = chunkSource;
  }
}
// Invalidate cached light lists across scenes whenever a wrapped Object3D hierarchy method is called, even if the call leaves the hierarchy unchanged.
let sceneGraphRevision = 0;
// Wrap Object3D.add, attach and remove once so each call invalidates cached scene light lists by advancing the graph revision before delegating to the original method.
function installSceneGraphRevisionHooks() {
  const object3DPrototype = Object3D.prototype;
  for (const item of ["add", "attach", "remove"]) {
    const value = object3DPrototype[item];
    object3DPrototype[item] = function (...value2) {
      sceneGraphRevision++;
      return value.apply(this, value2);
    };
  }
}
function visibleInHierarchy(object) {
  for (; object; object = object.parent) {
    if (!object.visible) {
      return false;
    }
  }
  return true;
}
const compareShadowLights = (leftLight, rightLight) => (rightLight.castShadow ? 2 : 0) - (leftLight.castShadow ? 2 : 0) + (rightLight.map ? 1 : 0) - (leftLight.map ? 1 : 0);
// Filter cached lights by camera layers and ancestor visibility, pack shadow matrices and parameters ahead of ambient and per-type data, and recreate the renderer’s buffer on the first write after context loss.
class SceneLightBuffer {
  constructor(gl) {
    this.gl = gl;
    gl.canvas.addEventListener("webglcontextlost", () => {
      this.buffer = null;
    });
  }
  data = new Float32Array(512);
  buffer = null;
  scenes = new WeakMap();
  lights = [];
  v = new Vector3();
  w = new Vector3();
  write(scene, camera) {
    const {
      lights: visibleLights,
      gl
    } = this;
    let sceneCache = this.scenes.get(scene);
    if (!sceneCache) {
      this.scenes.set(scene, sceneCache = {
        at: -1,
        all: []
      });
    }
    if (sceneCache.at !== sceneGraphRevision) {
      const {
        all
      } = sceneCache;
      sceneCache.at = sceneGraphRevision;
      all.length = 0;
      scene.traverse(value4 => {
        if (value4.isLight) {
          all.push(value4);
        }
      });
    }
    visibleLights.length = 0;
    for (const item29 of sceneCache.all) {
      if (item29.layers.test(camera.layers) && visibleInHierarchy(item29)) {
        visibleLights.push(item29);
      }
    }
    if (!visibleLights.length && this.buffer) {
      return;
    }
    visibleLights.sort(compareShadowLights);
    let directionalShadowCount = 0;
    let directionalCount = 0;
    let hemisphereCount = 0;
    let pointCount = 0;
    let spotCount = 0;
    for (const visibleLight of visibleLights) {
      if (visibleLight.isDirectionalLight) {
        directionalCount++;
        if (visibleLight.castShadow) {
          directionalShadowCount++;
        }
      } else {
        if (visibleLight.isHemisphereLight) {
          hemisphereCount++;
        } else {
          if (visibleLight.isPointLight) {
            pointCount++;
          } else {
            if (visibleLight.isSpotLight) {
              spotCount++;
            }
          }
        }
      }
    }
    let shadowMatrixOffset = 0;
    let shadowParamsOffset = directionalShadowCount * 16;
    let directionalOffset = directionalShadowCount * floatsPerDirectionalShadow + 4;
    let hemisphereOffset = directionalOffset + directionalCount * lightBlockLayout[0][3];
    let pointOffset = hemisphereOffset + hemisphereCount * lightBlockLayout[1][3];
    let spotOffset = pointOffset + pointCount * lightBlockLayout[2][3];
    const usedFloatCount = spotOffset + spotCount * lightBlockLayout[3][3];
    if (usedFloatCount > this.data.length) {
      this.data = new Float32Array(usedFloatCount * 2);
      if (this.buffer) {
        gl.deleteBuffer(this.buffer);
      }
      this.buffer = null;
    }
    const packedFloats = this.data;
    const viewMatrix = camera.matrixWorldInverse;
    const ambientOffset = directionalShadowCount * floatsPerDirectionalShadow;
    packedFloats[ambientOffset] = packedFloats[ambientOffset + 1] = packedFloats[ambientOffset + 2] = 0;
    for (const visibleLight2 of visibleLights) {
      const intensity2 = visibleLight2.intensity;
      const color = visibleLight2.color;
      if (visibleLight2.isDirectionalLight) {
        this.toward(visibleLight2, viewMatrix, directionalOffset);
        packedFloats[directionalOffset + 4] = color.r * intensity2;
        packedFloats[directionalOffset + 5] = color.g * intensity2;
        packedFloats[directionalOffset + 6] = color.b * intensity2;
        directionalOffset += lightBlockLayout[0][3];
        if (visibleLight2.castShadow) {
          const shadow = visibleLight2.shadow;
          shadow.updateMatrices(visibleLight2);
          shadow.matrix.toArray(packedFloats, shadowMatrixOffset);
          packedFloats[shadowParamsOffset] = shadow.intensity;
          packedFloats[shadowParamsOffset + 1] = shadow.bias;
          packedFloats[shadowParamsOffset + 2] = shadow.normalBias;
          packedFloats[shadowParamsOffset + 3] = shadow.radius;
          packedFloats[shadowParamsOffset + 4] = shadow.mapSize.x;
          packedFloats[shadowParamsOffset + 5] = shadow.mapSize.y;
          shadowMatrixOffset += 16;
          shadowParamsOffset += 8;
        }
      } else if (visibleLight2.isHemisphereLight) {
        const color2 = visibleLight2.groundColor;
        this.v.setFromMatrixPosition(visibleLight2.matrixWorld).transformDirection(viewMatrix).toArray(packedFloats, hemisphereOffset);
        packedFloats[hemisphereOffset + 4] = color.r * intensity2;
        packedFloats[hemisphereOffset + 5] = color.g * intensity2;
        packedFloats[hemisphereOffset + 6] = color.b * intensity2;
        packedFloats[hemisphereOffset + 8] = color2.r * intensity2;
        packedFloats[hemisphereOffset + 9] = color2.g * intensity2;
        packedFloats[hemisphereOffset + 10] = color2.b * intensity2;
        hemisphereOffset += lightBlockLayout[1][3];
      } else if (visibleLight2.isPointLight) {
        const object = visibleLight2;
        this.v.setFromMatrixPosition(object.matrixWorld).applyMatrix4(viewMatrix).toArray(packedFloats, pointOffset);
        packedFloats[pointOffset + 4] = color.r * intensity2;
        packedFloats[pointOffset + 5] = color.g * intensity2;
        packedFloats[pointOffset + 6] = color.b * intensity2;
        packedFloats[pointOffset + 7] = object.distance;
        packedFloats[pointOffset + 8] = object.decay;
        pointOffset += lightBlockLayout[2][3];
      } else if (visibleLight2.isSpotLight) {
        const object2 = visibleLight2;
        this.v.setFromMatrixPosition(object2.matrixWorld).applyMatrix4(viewMatrix).toArray(packedFloats, spotOffset);
        this.toward(object2, viewMatrix, spotOffset + 4);
        packedFloats[spotOffset + 8] = color.r * intensity2;
        packedFloats[spotOffset + 9] = color.g * intensity2;
        packedFloats[spotOffset + 10] = color.b * intensity2;
        packedFloats[spotOffset + 11] = object2.distance;
        packedFloats[spotOffset + 12] = object2.decay;
        packedFloats[spotOffset + 13] = Math.cos(object2.angle);
        packedFloats[spotOffset + 14] = Math.cos(object2.angle * (1 - object2.penumbra));
        spotOffset += lightBlockLayout[3][3];
      } else {
        if (visibleLight2.isAmbientLight) {
          packedFloats[ambientOffset] += color.r * intensity2;
          packedFloats[ambientOffset + 1] += color.g * intensity2;
          packedFloats[ambientOffset + 2] += color.b * intensity2;
        }
      }
    }
    if (this.buffer) {
      gl.bindBufferBase(gl.UNIFORM_BUFFER, lightBlockBinding, this.buffer);
    } else {
      this.buffer = gl.createBuffer();
      gl.bindBufferBase(gl.UNIFORM_BUFFER, lightBlockBinding, this.buffer);
      gl.bufferData(gl.UNIFORM_BUFFER, packedFloats.byteLength, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, packedFloats, 0, usedFloatCount);
  }
  toward(light, viewMatrix, directionOffset) {
    this.v.setFromMatrixPosition(light.matrixWorld).sub(this.w.setFromMatrixPosition(light.target.matrixWorld)).transformDirection(viewMatrix).toArray(this.data, directionOffset);
  }
}
// Let the Scene pre-render hook reuse one light buffer per renderer across scenes without keeping the renderer alive.
const lightBuffersByRenderer = new WeakMap();
patchLightUniformBlocks();
installSceneGraphRevisionHooks();
Scene.prototype.onBeforeRender = function (canvas, y, z) {
  let result = lightBuffersByRenderer.get(canvas);
  if (!result) {
    lightBuffersByRenderer.set(canvas, result = new SceneLightBuffer(canvas.getContext()));
  }
  result.write(this, z);
};
// Share uniform objects by reference so court materials, reflections and postprocessing see the same time, internal resolution, lighting effects and mirror fade across lazy imports.
const sharedSceneUniforms = {
  uTime: {
    value: 0
  },
  uLightsOut: {
    value: 0
  },
  uLightsColor: {
    value: new Color("#ff8a1f")
  },
  uFlight: {
    value: 0
  },
  uFlightFar: {
    value: 10
  },
  uResolution: {
    value: new Vector2(1920, 1080)
  },
  uPx: {
    value: 1
  },
  uEnvRim: {
    value: new Color("#8fb4ff")
  },
  uEnvRimStrength: {
    value: .55
  },
  uHype: {
    value: 0
  },
  uBeat: {
    value: 0
  },
  uMirrors: {
    value: 1
  }
};
const lightsOutGlow = .05;
const posterAspect = .71;
const newPosterPanel = () => ({
  no: 0,
  camera: new PerspectiveCamera(46, 16 / 9, .1, 80),
  star: null,
  other: null,
  rest: [],
  ball: null,
  side: 1,
  hit: new Vector2(.5, .5),
  night: 0
});
const posterStarLayer = 24;
const posterOpponentLayer = 25;
const posterBasketLayer = 26;
const posterBackgroundLayer = 27;
const posterLayerMask = 1 << posterStarLayer | 1 << posterOpponentLayer | 1 << posterBasketLayer | 1 << posterBackgroundLayer;
const posterKeyColor = new Color(0, 64, 0);
const posterHoopName = /^(?:arm|board|ring):0$|^nets$/;
const posterNoiseGLSL = `
  float n21( vec2 x ) {
    vec2 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( h21( i ), h21( i + vec2( 1, 0 ) ), f.x ), mix( h21( i + vec2( 0, 1 ) ), h21( i + vec2( 1, 1 ) ), f.x ), f.y );
  }`;
const paperFragment = `${posterSheetGLSL}
  vec2 polar( float turn, float r ) { float a = ( turn - 0.5 ) * 6.2831853; return vec2( cos( a ), sin( a ) ) * r; }
  /** A star with straight cuts and no two rays alike; pixels from its edge, negative inside. */
  float star( vec2 d, float R, float n ) {
    float k = ( atan( d.y, d.x ) / 6.2831853 + 0.5 ) * n, i = floor( k ), tip = 0.5 + ( h11( i + uSeed + 40.0 ) - 0.5 ) * 0.5;
    float foot = i + step( tip, k - i );
    vec2 a = polar( ( i + tip ) / n, R * mix( 0.72, 1.45, h11( i + uSeed ) ) ), b = polar( foot / n, R * mix( 0.42, 0.60, h11( mod( foot, n ) + uSeed + 80.0 ) ) ), e = b - a, m = vec2( e.y, -e.x ) / length( e );
    return dot( d - a, m ) * -sign( dot( -a, m ) ) * uResolution.y;
  }
  /** Wedges that begin somewhere around the hit and widen to the edge of the sheet. */
  float wedges( vec2 d, float n, float near, float wide ) {
    float r = length( d ), k = ( atan( d.y, d.x ) / 6.2831853 + 0.5 ) * n, i = floor( k ), h = h11( i + uSeed + 7.0 ), g = h11( i * 1.7 + uSeed + 19.0 );
    float w = clamp( ( r - near * mix( 0.8, 1.9, h ) ) * 0.8, 0.0, 1.0 ) * mix( 0.3, 1.0, g ) * wide, px = n / ( 6.2831853 * max( r, 0.05 ) * uResolution.y );
    return smoothstep( w + px, w - px, abs( fract( k ) - 0.5 + ( h - 0.5 ) * 0.25 ) * 2.0 ) * step( 0.001, w ) * step( 0.3, g );
  }
  void main() {
    vec2 d = ( vUv - uHit ) * vec2( uAspect, 1.0 ), o = ( vUv - 0.5 ) * vec2( uAspect, 1.0 );
    float black = max( uNegative, uNight );
    vec3 c = mix( uCrew, INK, black );
    c = mix( c, mix( uCrew, INK, mix( 0.55, 0.62, black ) ), dots( smoothstep( 0.30, 1.10, length( o ) ) * mix( 0.95, 0.8, black ), 11.0 ) );
    c = mix( c, mix( INK, uCrew, black ), max( wedges( d, 44.0, 0.58, 0.9 ), wedges( d, 120.0, 0.72, 0.55 ) ) );
    if ( uNegative < 0.5 ) {
      float s = star( d, 0.40, 15.0 );
      c = mix( c, INK, cut( s - 10.0 * uPx ) );
      c = mix( c, mix( CHALK, uCrew, uNight ), cut( s ) );
    }
    outColor = vec4( c, 1.0 );
  }`;
const inkFragment = `${posterSheetGLSL}
  uniform vec3 uDark, uLight, uEdge; uniform float uLine;
  void main() {
    float a = cover( gl_FragCoord.xy ), line = uLine > 0.0 && a < 0.999 ? around( uLine, 12 ) : 0.0;
    // A pixel on the edge knows its light only roughly.
    float L = luma( light( a ) ) * smoothstep( 0.80, 1.0, a );
    vec3 c = mix( uDark, uLight, max( smoothstep( 0.30, 0.34, L ), dots( smoothstep( 0.03, 0.32, L ) * 0.9, 6.0 ) ) );
    outColor = vec4( mix( uEdge, c, a ), max( line, a ) );
  }`;
const posterColorFragment = `${posterSheetGLSL}${posterNoiseGLSL}
  void main() {
    float a = cover( gl_FragCoord.xy ), R = 7.0 * mix( 0.75, 1.3, n21( vUv * vec2( uAspect, 1.0 ) * 22.0 + uSeed ) ), white = a, back = a;
    if ( a < 0.999 ) {
      white = max( a, max( around( R, 16 ), around( R * 0.55, 10 ) ) );
      // What he throws onto the paper, a little to the side: he lies on top of it.
      back = max( white, around( R + 5.0, 14 ) );
      vec2 at = gl_FragCoord.xy + vec2( -14.0, 11.0 ) * uPx;
      for ( int i = 0; i < 12; i++ ) { float t = float( i ) * 0.5236; back = max( back, cover( at + vec2( cos( t ), sin( t ) ) * R * uPx ) ); }
    }
    vec3 c = light( a ); float L = luma( c );
    // Paint: few steps, strong colours, and black where the lamp does not reach.
    c = pow( c / max( 1.0, max( c.r, max( c.g, c.b ) ) ), vec3( 0.4545 ) );
    float s = luma( c );
    c = mix( INK, mix( vec3( s ), c, 1.25 ), smoothstep( 0.05, 0.22, s ) );
    c = mix( c, L > 0.32 ? CHALK : L > 0.055 ? uCrew : INK, uNegative );
    outColor = vec4( clamp( mix( mix( INK, uCrew, max( uNegative, uNight ) ), mix( CHALK, c, a ), white ), 0.0, 1.0 ), back );
  }`;
const tornPosterFragment = `${posterSheetGLSL}${posterNoiseGLSL}
  uniform vec4 uCrop; uniform float uTear;
  float rough( vec2 x ) { return n21( x ) * 0.55 + n21( x * 2.7 + 9.0 ) * 0.3 + n21( x * 7.0 + 4.0 ) * 0.15 - 0.5; }
  float tape( vec2 q, float turn ) {
    float c = cos( turn ), s = sin( turn ); q = vec2( q.x * c + q.y * s, q.y * c - q.x * s );
    return step( abs( q.x + ( fract( q.y * 110.0 ) - 0.5 ) * 0.007 ), 0.082 ) * step( abs( q.y ), 0.023 );
  }
  void main() {
    vec2 q = vUv * vec2( 0.75, 1.0 ), s = q * 9.0 + uTear, fold = q - vec2( 0.375, 0.5 );
    float coarse = rough( s ), fine = rough( s * 4.0 ), hand = fract( uTear * 0.37 ) < 0.5 ? -1.0 : 1.0;
    float edge = min( min( q.x - 0.05, 0.70 - q.x ), min( q.y - 0.05, 0.95 - q.y ) ) + fine * 0.006;
    float torn = min( dot( q - vec2( 0.375 + hand * 0.325, 0.05 ), normalize( vec2( -hand, 1.15 ) ) ) - 0.15 + coarse * 0.13, q.y - 0.065 + coarse * 0.05 ) + fine * 0.02;
    float bare = mix( 0.004, 0.030, n21( s * 1.7 ) ), ink = smoothstep( 0.018, 0.020, edge ) * smoothstep( bare, bare + 0.003, torn );
    vec2 at = uCrop.xy + uCrop.zw * ( q - 0.068 ) / vec2( 0.614, 0.864 ), px = uCrop.zw / vec2( 0.614, 0.864 ) / vec2( 512.0 );
    vec3 c = vec3( 0.0 );
    for ( int i = 0; i < 16; i++ ) c += textureLod( tSheet, at + ( vec2( i & 3, i >> 2 ) - 1.5 ) * 0.25 * px, 0.0 ).rgb / 16.0;
    // White where the folds have rubbed the ink off, and never quite flat again.
    float worn = max( smoothstep( 0.006, 0.0, abs( fold.x ) ) * step( 0.40, n21( q.yy * 50.0 + uTear ) ), smoothstep( 0.006, 0.0, abs( fold.y ) ) * step( 0.40, n21( q.xx * 50.0 + uTear ) ) );
    c = mix( CHALK * ( 0.96 + 0.10 * fine ), c, ink * ( 1.0 - 0.7 * worn ) );
    c *= 1.0 + 0.09 * ( exp( -abs( fold.x ) * 24.0 ) * sign( fold.x ) + exp( -abs( fold.y ) * 24.0 ) * sign( fold.y ) ) + 0.20 * rough( vec2( q.x * 3.0, q.y * 7.0 ) + uTear );
    float strip = max( tape( q - vec2( 0.08, 0.925 ), 0.72 ), tape( q - vec2( 0.67, 0.925 ), -0.80 ) );
    c = clamp( mix( c, vec3( 0.84, 0.76, 0.56 ), strip * 0.85 ), 0.0, 1.0 );
    outColor = vec4( mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) ), max( step( 0.0, min( edge, torn ) ), strip ) );
  }`;
// Cache each panel by number and destination, draw paper, background players, hoop, optional second player and star with ball in order, then restore temporary lighting and renderer state in finally.
class PosterPass {
  shared = {
    tSheet: {
      value: null
    },
    uHit: {
      value: new Vector2()
    },
    uResolution: sharedSceneUniforms.uResolution,
    uCrew: {
      value: new Color()
    },
    uAspect: {
      value: 1.78
    },
    uPx: sharedSceneUniforms.uPx,
    uSeed: {
      value: 0
    },
    uNegative: {
      value: 0
    },
    uNight: {
      value: 0
    }
  };
  tones = {
    uDark: {
      value: new Color()
    },
    uLight: {
      value: new Color()
    },
    uEdge: {
      value: new Color()
    },
    uLine: {
      value: 0
    }
  };
  bill = {
    ...this.shared,
    uCrop: {
      value: new Vector4()
    },
    uTear: {
      value: 0
    }
  };
  paper;
  print;
  color;
  poster;
  passes;
  no = -1;
  into = null;
  lamps = [];
  was = [];
  clear = new Color();
  rim = new Color();
  place = new Vector3();
  ground = new Color();
  soil = new Color();
  static INK = new Color(.03, .026, .048);
  static CHALK = new Color(.957, .937, .902);
  constructor(createPass) {
    this.paper = createPass(paperFragment, this.shared);
    this.print = createPass(inkFragment, {
      ...this.shared,
      ...this.tones
    }, NormalBlending);
    this.color = createPass(posterColorFragment, this.shared, NormalBlending);
    this.poster = createPass(tornPosterFragment, this.bill);
    this.print.material.transparent = this.color.material.transparent = true;
    this.passes = [this.paper, this.print, this.color, this.poster];
  }
  paste(renderer, texture, print) {
    this.shared.tSheet.value = texture.texture;
    this.bill.uCrop.value.copy(print.crop);
    this.bill.uTear.value = print.seed;
    this.poster.render(renderer, print.into);
  }
  draw(renderer, scene, panel, impactColor, inverted, sceneTarget, outputTarget) {
    if (this.no === panel.no && this.into === outputTarget) {
      return;
    }
    this.no = panel.no;
    this.into = outputTarget;
    this.sort(scene, panel);
    const panelUniforms = this.shared;
    const panelCamera = panel.camera;
    const {
      INK: inkColor2,
      CHALK: chalkColor2
    } = PosterPass;
    const toneUniforms = this.tones;
    panelUniforms.tSheet.value = sceneTarget.texture;
    panelUniforms.uHit.value.copy(panel.hit);
    panelUniforms.uAspect.value = panelCamera.aspect;
    panelUniforms.uSeed.value = panel.no * 7.31 % 97;
    panelUniforms.uNegative.value = inverted;
    panelUniforms.uNight.value = panel.night;
    panelUniforms.uCrew.value.setRGB(Math.pow(impactColor.r, .4545), Math.pow(impactColor.g, .4545), Math.pow(impactColor.b, .4545));
    const useDarkPalette = inverted > 0 || panel.night > 0;
    this.ground.copy(panelUniforms.uCrew.value);
    this.paper.render(renderer, outputTarget);
    this.stage(renderer, scene, panelCamera, panel.side, () => {
      const apply3 = value4 => {
        panelCamera.layers.set(value4);
        renderer.setRenderTarget(sceneTarget);
        renderer.clear();
        renderer.render(scene, panelCamera);
      };
      apply3(posterBackgroundLayer);
      toneUniforms.uLine.value = 0;
      toneUniforms.uDark.value.copy(this.ground).lerp(inkColor2, useDarkPalette ? .86 : .62);
      toneUniforms.uLight.value.copy(this.ground).lerp(inkColor2, useDarkPalette ? .7 : .34);
      toneUniforms.uEdge.value.copy(toneUniforms.uDark.value);
      this.print.render(renderer, outputTarget);
      apply3(posterBasketLayer);
      toneUniforms.uLine.value = 4;
      toneUniforms.uDark.value.copy(inkColor2);
      toneUniforms.uLight.value.copy(chalkColor2);
      toneUniforms.uEdge.value.copy(useDarkPalette ? this.ground : inkColor2);
      this.print.render(renderer, outputTarget);
      if (panel.other) {
        apply3(posterOpponentLayer);
        toneUniforms.uLight.value.lerp(this.ground, .32);
        this.print.render(renderer, outputTarget);
      }
      apply3(posterStarLayer);
      this.color.render(renderer, outputTarget);
    });
  }
  sort(scene, panel) {
    this.lamps.length = 0;
    scene.traverse(entry => {
      let result2 = 0;
      if (entry.isLight) {
        result2 = posterLayerMask;
        this.lamps.push(entry);
      } else if (posterHoopName.test(entry.name)) {
        const boundingBox = entry.geometry.boundingBox;
        if (entry.name === "nets" || !boundingBox || (boundingBox.min.x + boundingBox.max.x) * panel.side > 0) {
          result2 = 1 << posterBasketLayer;
        }
      }
      entry.layers.mask = entry.layers.mask & ~posterLayerMask | result2;
    });
    const enableMeshLayer = (first, second) => first.traverse(entry => {
      if (entry.isMesh && entry.name !== "contact") {
        entry.layers.enable(second);
      }
    });
    for (const item29 of panel.rest) {
      enableMeshLayer(item29, posterBackgroundLayer);
    }
    if (panel.other) {
      enableMeshLayer(panel.other, posterOpponentLayer);
    }
    if (panel.star) {
      enableMeshLayer(panel.star, posterStarLayer);
    }
    if (panel.ball) {
      enableMeshLayer(panel.ball.children[0], posterStarLayer);
    }
  }
  stage(renderer, scene, panel, target, draw) {
    const {
      lamps: lights,
      was: savedLights,
      place: savedKeyPosition,
      rim: savedRimColor
    } = this;
    const cameraWorldElements = panel.matrixWorld.elements;
    const keyLateralWeight = target * cameraWorldElements[0] < 0 ? .75 : -.75;
    const fog = scene.fog;
    const savedFogNear = fog?.near ?? 0;
    const savedFogFar = fog?.far ?? 0;
    const savedBackground = scene.background;
    const savedEnvironmentIntensity = scene.environmentIntensity;
    const savedWorldAutoUpdate = scene.matrixWorldAutoUpdate;
    const savedShadowAutoUpdate = renderer.shadowMap.autoUpdate;
    const savedLightsOut = sharedSceneUniforms.uLightsOut.value;
    const savedRimStrength = sharedSceneUniforms.uEnvRimStrength.value;
    const savedClearAlpha = renderer.getClearAlpha();
    renderer.getClearColor(this.clear);
    savedRimColor.copy(sharedSceneUniforms.uEnvRim.value);
    lights.forEach((item29, index16) => {
      (savedLights[index16] ??= {
        i: 0,
        c: new Color()
      }).i = item29.intensity;
      savedLights[index16].c.copy(item29.color);
      item29.intensity = 0;
    });
    const keyLight = lights.find(item29 => item29.isDirectionalLight && item29.castShadow);
    const hemisphereLight = lights.find(item29 => item29.isHemisphereLight);
    const savedShadowIntensity = keyLight?.shadow.intensity ?? 1;
    if (keyLight) {
      savedKeyPosition.copy(keyLight.position);
      keyLight.intensity = 3.4;
      keyLight.color.setRGB(1, 1, 1);
      keyLight.shadow.intensity = 0;
      keyLight.position.set(keyLateralWeight * cameraWorldElements[0] + .75 * cameraWorldElements[4] + .35 * cameraWorldElements[8], keyLateralWeight * cameraWorldElements[1] + .75 * cameraWorldElements[5] + .35 * cameraWorldElements[9], keyLateralWeight * cameraWorldElements[2] + .75 * cameraWorldElements[6] + .35 * cameraWorldElements[10]).multiplyScalar(40);
      keyLight.updateMatrixWorld();
    }
    if (hemisphereLight) {
      this.soil.copy(hemisphereLight.groundColor);
      hemisphereLight.intensity = .25;
      hemisphereLight.color.setRGB(1, 1, 1);
      hemisphereLight.groundColor.setRGB(.22, .22, .35);
    }
    if (fog) {
      fog.near = 500;
      fog.far = 900;
    }
    scene.background = null;
    scene.environmentIntensity = .25;
    scene.matrixWorldAutoUpdate = false;
    sharedSceneUniforms.uLightsOut.value = 0;
    sharedSceneUniforms.uEnvRim.value.copy(PosterPass.CHALK);
    sharedSceneUniforms.uEnvRimStrength.value = 1.4;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(posterKeyColor, 1);
    try {
      draw();
    } finally {
      lights.forEach((item29, index16) => {
        item29.intensity = savedLights[index16].i;
        item29.color.copy(savedLights[index16].c);
      });
      if (keyLight) {
        keyLight.position.copy(savedKeyPosition);
        keyLight.shadow.intensity = savedShadowIntensity;
        keyLight.updateMatrixWorld();
      }
      if (hemisphereLight) {
        hemisphereLight.groundColor.copy(this.soil);
      }
      if (fog) {
        fog.near = savedFogNear;
        fog.far = savedFogFar;
      }
      scene.background = savedBackground;
      scene.environmentIntensity = savedEnvironmentIntensity;
      scene.matrixWorldAutoUpdate = savedWorldAutoUpdate;
      sharedSceneUniforms.uLightsOut.value = savedLightsOut;
      sharedSceneUniforms.uEnvRim.value.copy(savedRimColor);
      sharedSceneUniforms.uEnvRimStrength.value = savedRimStrength;
      renderer.shadowMap.autoUpdate = savedShadowAutoUpdate;
      renderer.setClearColor(this.clear, savedClearAlpha);
    }
  }
}
const neutralGrade = {
  contrast: 1.04,
  saturation: 1.06,
  lift: [0, 0, 0],
  gamma: [1, 1, 1],
  gain: [1, 1, 1],
  shadowTint: "#3a4a8a",
  highlightTint: "#ffd9a8",
  split: .12,
  vignette: .28,
  grain: .12
};
const defaultCourtLook = {
  key: {
    color: "#fff1dc",
    intensity: 3,
    dir: [-.45, .8, .5]
  },
  hemi: {
    sky: "#9fb8ff",
    ground: "#6b5a52",
    intensity: 1.3
  },
  fog: {
    color: "#22263a",
    near: 40,
    far: 140
  },
  envIntensity: .5,
  rim: {
    color: "#9fc0ff",
    intensity: .6
  },
  exposure: 1,
  bloom: {
    strength: .55,
    threshold: 1,
    radius: .7
  },
  grade: neutralGrade
};
// Replace the sampler2DShadow getShadow function before the VSM branch with four weighted comparison samples below radius 1.5 or nine otherwise, then mix by shadow intensity.
const shadowSamplingGLSL = `
  float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias;
    if ( c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0 ) return 1.0;
    #define AT( X, Y ) textureLod( shadowMap, vec3( at + vec2( X, Y ), c.z ), 0.0 )
    vec2 px = 1.0 / shadowMapSize, p = c.xy * shadowMapSize, k = floor( p + 0.5 ), st = p + 0.5 - k, at = ( k - 0.5 ) * px; float lit;
    if ( shadowRadius < 1.5 ) {
      vec2 a = 3.0 - 2.0 * st, b = 1.0 + 2.0 * st, u = ( ( 2.0 - st ) / a - 1.0 ) * px, v = ( st / b + 1.0 ) * px;
      lit = ( a.y * ( a.x * AT( u.x, u.y ) + b.x * AT( v.x, u.y ) ) + b.y * ( a.x * AT( u.x, v.y ) + b.x * AT( v.x, v.y ) ) ) / 16.0;
    } else {
      vec2 a = 4.0 - 3.0 * st, d = 1.0 + 3.0 * st, u = ( ( 3.0 - 2.0 * st ) / a - 2.0 ) * px, m = ( 3.0 + st ) / 7.0 * px, v = ( st / d + 2.0 ) * px;
      lit = ( a.y * ( a.x * AT( u.x, u.y ) + 7.0 * AT( m.x, u.y ) + d.x * AT( v.x, u.y ) ) + 7.0 * ( a.x * AT( u.x, m.y ) + 7.0 * AT( m.x, m.y ) + d.x * AT( v.x, m.y ) )
          + d.y * ( a.x * AT( u.x, v.y ) + 7.0 * AT( m.x, v.y ) + d.x * AT( v.x, v.y ) ) ) / 144.0;
    }
    return mix( 1.0, lit, shadowIntensity );
  }`;
{
  const values = ShaderChunk.shadowmap_pars_fragment;
  const value = values.indexOf("float getShadow( sampler2DShadow");
  const value2 = values.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )", value);
  if (value > 0 && value2 > value) {
    ShaderChunk.shadowmap_pars_fragment = `${values.slice(0, value)}${shadowSamplingGLSL}
	${values.slice(value2)}`;
  }
}
const nightFogColor = new Color("#120c22");
// Configure the key shadow filter from map size, dim the court and practical lights during Lights Out, and suppress the flight fog adjustment when darkness exceeds 0.3.
class CourtLighting {
  constructor(scene, shadowSize = 4096) {
    this.scene = scene;
    this.group.name = "lights";
    const keyShadow = this.key.shadow;
    this.key.castShadow = true;
    keyShadow.mapSize.set(shadowSize, shadowSize);
    keyShadow.camera.left = -17;
    keyShadow.camera.right = 17;
    keyShadow.camera.top = 13;
    keyShadow.camera.bottom = -13;
    keyShadow.camera.near = 1;
    keyShadow.camera.far = 90;
    keyShadow.bias = -4e-4;
    keyShadow.normalBias = shadowSize > 1024 ? .025 : .05;
    keyShadow.radius = shadowSize > 2048 ? 2 : 1;
    this.group.add(this.key, this.key.target, this.fill, this.fill.target, this.hemi);
    scene.add(this.group);
  }
  group = new Group();
  key = new DirectionalLight("#ffffff", 1);
  fill = new DirectionalLight("#ffffff", 0);
  hemi = new HemisphereLight("#ffffff", "#444444", 1);
  look = defaultCourtLook;
  practicals = [];
  fogBase = new Color();
  tmp = new Color();
  setLook(look) {
    this.look = look;
    this.key.color.set(look.key.color);
    this.key.shadow.intensity = look.key.shadow ?? 1;
    this.key.position.fromArray(look.key.dir).normalize().multiplyScalar(45);
    this.key.target.position.set(0, 0, 0);
    if (look.fill) {
      this.fill.visible = true;
      this.fill.color.set(look.fill.color);
      this.fill.position.fromArray(look.fill.dir).normalize().multiplyScalar(40);
    } else {
      this.fill.visible = false;
    }
    this.hemi.color.set(look.hemi.sky);
    this.hemi.groundColor.set(look.hemi.ground);
    this.fogBase.set(look.fog.color);
    this.scene.fog = new Fog(look.fog.color, look.fog.near, look.fog.far);
    sharedSceneUniforms.uEnvRim.value.set(look.rim.color);
    sharedSceneUniforms.uEnvRimStrength.value = look.rim.intensity;
    this.update(sharedSceneUniforms.uLightsOut.value);
  }
  addPractical(light, lightsOutFraction = .03) {
    this.practicals.push({
      light,
      base: light.intensity,
      survives: lightsOutFraction
    });
    this.group.add(light);
  }
  setPractical(light, intensityMultiplier) {
    const practical = this.practicals.find(item29 => item29.light === light);
    if (practical) {
      light.intensity = practical.base * intensityMultiplier * MathUtils.lerp(1, practical.survives, sharedSceneUniforms.uLightsOut.value);
    }
  }
  update(time) {
    const look = this.look;
    const lerp2 = MathUtils.lerp;
    this.key.intensity = look.key.intensity * lerp2(1, .05, time);
    this.fill.intensity = (look.fill?.intensity ?? 0) * lerp2(1, .04, time);
    this.hemi.intensity = look.hemi.intensity * lerp2(1, .1, time);
    this.scene.environmentIntensity = look.envIntensity * lerp2(1, .06, time);
    for (const practical of this.practicals) {
      practical.light.intensity = practical.base * lerp2(1, practical.survives, time);
    }
    const fog = this.scene.fog;
    if (!fog) {
      return;
    }
    fog.color.copy(this.fogBase).lerp(this.tmp.copy(sharedSceneUniforms.uLightsColor.value).multiplyScalar(.012), time);
    const flightAmount = time > .3 ? 0 : sharedSceneUniforms.uFlight.value;
    const flightFar = sharedSceneUniforms.uFlightFar.value;
    fog.near = lerp2(look.fog.near, flightFar + 1.5, flightAmount);
    fog.far = lerp2(look.fog.far, flightFar + 16, flightAmount);
    fog.color.lerp(nightFogColor, .93 * flightAmount);
  }
  dispose() {
    this.key.shadow.map?.dispose();
    this.scene.remove(this.group);
  }
}
const basePixelBudget = 1920 * 1200;
// Cap canvas DPR by the preset and texture limits, then reduce the preset render scale only when canvas area exceeds both the target DPR budget and 1920 × 1200 pixels.
function fitResolution(preset, cssWidth, cssHeight, pixelRatio, maxTextureSize = 16384) {
  const ratio = Math.min(pixelRatio, preset.maxDpr, maxTextureSize / cssWidth, maxTextureSize / cssHeight);
  const width = Math.max(2, Math.round(cssWidth * ratio));
  const height = Math.max(2, Math.round(cssHeight * ratio));
  return {
    w: width,
    h: height,
    scale: preset.scale * Math.min(1, Math.sqrt(Math.max(cssWidth * cssHeight * preset.dpr * preset.dpr, basePixelBudget) / (width * height)))
  };
}
const createPostEffects = () => ({
  radial: 0,
  radialX: .5,
  radialY: .5,
  aberration: 0,
  impact: 0,
  impactColor: new Color("#ff8a1f"),
  flash: 0,
  fade: 0,
  bars: 0,
  saturation: 1,
  invert: 0,
  panel: newPosterPanel(),
  print: null,
  lines: 0
});
const fullscreenVertexShader = `
in vec3 position; out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
// Share triangle geometry and an orthographic camera across passes while drawing each material in its own scene and restoring the renderer's autoClear flag after the draw.
class FullscreenTrianglePass {
  constructor(material) {
    this.material = material;
    if (!FullscreenTrianglePass.geo) {
      const bufferGeometry = new BufferGeometry();
      bufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      FullscreenTrianglePass.geo = bufferGeometry;
    }
    this.mesh = new Mesh(FullscreenTrianglePass.geo, material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }
  static geo = null;
  mesh;
  static cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene = new Scene();
  render(renderer, outputTarget, autoClear = false) {
    const previousAutoClear = renderer.autoClear;
    renderer.autoClear = autoClear;
    renderer.setRenderTarget(outputTarget);
    renderer.render(this.scene, FullscreenTrianglePass.cam);
    renderer.autoClear = previousAutoClear;
  }
}
const createScreenPass = (fragmentShader, uniforms, blending = NoBlending) => new FullscreenTrianglePass(new RawShaderMaterial({
  glslVersion: GLSL3,
  vertexShader: fullscreenVertexShader,
  fragmentShader: `precision highp float;
in vec2 vUv; out vec4 outColor;
${fragmentShader}`,
  uniforms,
  depthTest: false,
  depthWrite: false,
  blending
}));
// Use packed R11F_G11F_B10F color without depth for bloom and reuse the format with depth enabled for lean scene targets.
const bloomTargetOptions = {
  format: RGBFormat,
  type: UnsignedInt101111Type,
  depthBuffer: false
};
// Keep ten bits per color channel without a depth buffer in the graded image and the optional antialiased image before output scaling.
const colorTargetOptions = {
  format: RGBAFormat,
  type: "UNSIGNED_INT_2_10_10_10_REV",
  internalFormat: "RGB10_A2",
  depthBuffer: false
};
const fullMsaaPixelLimit = 6e6;
function createGrainTexture() {
  const uint8Array = new Uint8Array(262144);
  for (let index = 0; index < uint8Array.length; index++) {
    uint8Array[index] = index % 4 < 3 ? (Math.random() + Math.random()) * 128 : Math.random() * 256;
  }
  const dataTexture = new DataTexture(uint8Array, 256, 256);
  dataTexture.needsUpdate = true;
  return dataTexture;
}
// Use unsigned-byte SMAA targets and explicit mip level zero in the weights shader, swapping in the finish shader only for screen output and restoring the original blend before disposal.
class SmaaOutputPass {
  pass = new SMAAPass();
  inner = this.pass;
  between = this.inner._materialBlend;
  last;
  constructor(finishUniforms) {
    for (const item29 of [this.inner._edgesRT, this.inner._weightsRT]) {
      item29.texture.type = UnsignedByteType;
    }
    const weightsMaterial = this.inner._materialWeights;
    weightsMaterial.fragmentShader = weightsMaterial.fragmentShader.replace(/texture2D\( (\w+), ([^;]*?), 0\.0 \)/g, "textureLod( $1, $2, 0.0 )").replace(/texture2D\( (\w+), (\w+) \)/g, "textureLod( $1, $2, 0.0 )");
    this.last = new ShaderMaterial({
      name: "smaa-out",
      uniforms: {
        ...this.between.uniforms,
        ...finishUniforms
      },
      vertexShader: SMAABlendShader.vertexShader,
      depthTest: false,
      depthWrite: false,
      fragmentShader: SMAABlendShader.fragmentShader.replace(/void main\(\)[\s\S]*$/, `${finishGLSL}
        void main() { gl_FragColor = vec4( finish( SMAANeighborhoodBlendingPS( vUv, vOffset, tColor, tDiffuse ).rgb, vUv ), 1.0 ); }`)
    });
  }
  setSize(widthPx, heightPx) {
    this.pass.setSize(widthPx, heightPx);
  }
  get materials() {
    return [this.inner._materialEdges, this.inner._materialWeights, this.between, this.last];
  }
  render(renderer, inputTarget, outputTarget) {
    this.inner._materialBlend = outputTarget ? this.between : this.last;
    this.pass.renderToScreen = !outputTarget;
    this.pass.render(renderer, outputTarget, inputTarget, 0, false);
  }
  dispose() {
    this.inner._materialBlend = this.between;
    this.last.dispose();
    this.pass.dispose();
  }
}
// Route regular frames through scene, bloom and grading or draw an impact panel directly into the graded target, then apply SMAA or FXAA and run a separate output pass only when scaled.
class Graphics {
  constructor(canvas, quality = "high") {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      stencil: false,
      depth: false,
      powerPreference: "high-performance"
    });
    const renderer = this.renderer;
    renderer.debug.checkShaderErrors = new URLSearchParams(location.search).has("check");
    renderer.toneMapping = NoToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.info.autoReset = false;
    this.quality = quality;
    this.spec = qualityPresets[quality];
    this.down = createScreenPass(`
      uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold, uFirst;
      // max() first: it turns a NaN from any material into black before it can spread.
      vec3 s( vec2 o ) { return min( max( texture( tSrc, vUv + o * uTexel ).rgb, vec3( 0.0 ) ), vec3( 60.0 ) ); }
      float w( vec3 c ) { return 1.0 / ( 1.0 + max( c.r, max( c.g, c.b ) ) ); }
      void main() {
        vec3 a = s( vec2( -2, 2 ) ), b = s( vec2( 0, 2 ) ), c = s( vec2( 2, 2 ) ), d = s( vec2( -2, 0 ) ), e = s( vec2( 0 ) ), f = s( vec2( 2, 0 ) ),
             g = s( vec2( -2, -2 ) ), h = s( vec2( 0, -2 ) ), i = s( vec2( 2, -2 ) ), j = s( vec2( -1, 1 ) ), k = s( vec2( 1, 1 ) ), l = s( vec2( -1, -1 ) ), m = s( vec2( 1, -1 ) );
        vec3 col;
        if ( uFirst > 0.5 ) {
          // Karis average stops single hot pixels from flickering.
          vec3 g0 = ( a + b + d + e ) * 0.25, g1 = ( b + c + e + f ) * 0.25, g2 = ( d + e + g + h ) * 0.25, g3 = ( e + f + h + i ) * 0.25, g4 = ( j + k + l + m ) * 0.25;
          float w0 = w( g0 ) * 0.125, w1 = w( g1 ) * 0.125, w2 = w( g2 ) * 0.125, w3 = w( g3 ) * 0.125, w4 = w( g4 ) * 0.5;
          col = ( g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4 ) / ( w0 + w1 + w2 + w3 + w4 );
          float br = max( col.r, max( col.g, col.b ) );
          float knee = uThreshold * 0.5 + 1e-4;
          float soft = clamp( br - uThreshold + knee, 0.0, 2.0 * knee ); soft = soft * soft / ( 4.0 * knee );
          col *= max( soft, br - uThreshold ) / max( br, 1e-4 );
        } else {
          col = e * 0.125 + ( a + c + g + i ) * 0.03125 + ( b + d + f + h ) * 0.0625 + ( j + k + l + m ) * 0.125;
        }
        outColor = vec4( max( col, vec3( 0.0 ) ), 1.0 );
      }`, {
      tSrc: {
        value: null
      },
      uTexel: {
        value: new Vector2()
      },
      uThreshold: {
        value: 1
      },
      uFirst: {
        value: 0
      }
    });
    this.up = createScreenPass(`
      uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uRadius, uWeight;
      void main() {
        vec2 o = uTexel * uRadius;
        vec3 c = texture( tSrc, vUv ).rgb * 4.0;
        c += ( texture( tSrc, vUv + vec2( -o.x, 0 ) ).rgb + texture( tSrc, vUv + vec2( o.x, 0 ) ).rgb + texture( tSrc, vUv + vec2( 0, -o.y ) ).rgb + texture( tSrc, vUv + vec2( 0, o.y ) ).rgb ) * 2.0;
        c += texture( tSrc, vUv + o ).rgb + texture( tSrc, vUv - o ).rgb + texture( tSrc, vUv + vec2( o.x, -o.y ) ).rgb + texture( tSrc, vUv + vec2( -o.x, o.y ) ).rgb;
        outColor = vec4( c / 16.0 * uWeight, 1.0 );
      }`, {
      tSrc: {
        value: null
      },
      uTexel: {
        value: new Vector2()
      },
      uRadius: {
        value: 1
      },
      uWeight: {
        value: 1
      }
    }, AdditiveBlending);
    const gradeFragmentSource = `
      uniform sampler2D tScene, tBloom;
      uniform float uExposure, uBloom, uContrast, uSat, uSplit, uVignette, uTime, uAspect, uPx;
      uniform vec3 uLift, uGamma, uGain, uShadowTint, uHighTint;
      uniform float uRadial, uAb, uLines, uFlash, uLightsOut, uFxSat;
      uniform vec2 uCenter, uResolution; uniform vec3 uLightsColor;
      float luma( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
      float hash( vec2 p ) { p = fract( p * vec2( 443.897, 441.423 ) ); p += dot( p, p.yx + 19.19 ); return fract( ( p.x + p.y ) * p.x ); }
      // Paint looks rich because contrast and toe SUBTRACT: the weakest channel sinks first. Near
      // black that same subtraction tears a glow into zones of pure red, violet and blue, so there
      // both of them scale the colour instead. The brightness is the same either way.
      float richness( float L ) { return smoothstep( 0.004, 0.040, L ) * ( 1.0 - 0.25 * uLightsOut ); }
      vec3 contrast( vec3 c, float k ) {
        float L = max( luma( c ), 1e-5 );
        vec3 keep = c * ( L > 0.18 ? ( ( L - 0.18 ) * k + 0.18 ) / L : pow( L / 0.18, k - 1.0 ) );
        return mix( keep, max( ( c - 0.18 ) * k + 0.18, vec3( 0.0 ) ), richness( L ) );
      }
      // Khronos PBR neutral, which keeps saturated paint true until the very top. Only real light,
      // several times brighter than white, leaves that path and burns out like a lamp does:
      // sodium to gold, not to salmon, and arc light to ice. Pink and violet neon stay what they are.
      vec3 tone( vec3 c ) {
        float x = min( c.r, min( c.g, c.b ) ), L = max( luma( c ), 1e-5 );
        float o = x < 0.08 ? x - 6.25 * x * x : 0.04;
        c = mix( c * ( 1.0 - o / L ), c - o, richness( L ) );
        float p = max( c.r, max( c.g, c.b ) );
        if ( p < 0.76 ) return c;
        const float d = 0.24;
        float np = 1.0 - d * d / ( p + d - 0.76 );
        vec3 n = c * np / p;
        n = mix( n, vec3( np ), 1.0 - 1.0 / ( 0.15 * ( p - np ) + 1.0 ) );
        vec3 each = mix( c, 1.0 - d * d / ( max( c, vec3( 0.76 ) ) + d - 0.76 ), step( 0.76, c ) );
        float lamp = smoothstep( 1.1, 3.2, p ) * smoothstep( 0.0, 0.12, ( c.g - min( c.r, c.b ) ) / p );
        return mix( n, each, 0.72 * lamp );
      }
      vec3 fetch( vec2 uv ) {
        vec3 c = textureLod( tScene, uv, 0.0 ).rgb;
        #ifdef EFFECTS
          vec2 d = ( uv - 0.5 ) * uAb * 0.03;
          c.r = textureLod( tScene, uv + d, 0.0 ).r; c.b = textureLod( tScene, uv - d, 0.0 ).b;
        #endif
        return max( c, vec3( 0.0 ) );
      }
      // Hand-cut focus lines: wedges that start somewhere outside the subject and widen to the edge.
      float focusLines( vec2 uv, float amount, float beat, out float white ) {
        vec2 d = ( uv - uCenter ) * vec2( uAspect, 1.0 ); float r = length( d ), a = atan( d.y, d.x ) / 6.2831853 + 0.5;
        float n = 170.0, k = a * n, id = floor( k );
        float h = hash( vec2( id + 3.0, beat ) ), h2 = hash( vec2( id * 1.7 + 9.0, beat + 5.0 ) );
        float start = mix( 0.40, 1.15, h ) + ( 1.0 - amount ) * 0.55;
        float w = clamp( ( r - start ) * 1.1, 0.0, 1.0 ) * mix( 0.16, 0.62, h2 );
        float px = n / ( 6.2831853 * max( r, 0.05 ) * uResolution.y );
        white = step( 0.36, hash( vec2( id, 17.0 ) ) );
        return smoothstep( w + px, w - px, abs( fract( k ) - 0.5 ) * 2.0 ) * step( 0.001, w ) * step( 0.34, h2 );
      }
      void main() {
        vec2 uv = vUv;
        vec3 c;
        #ifdef EFFECTS
        if ( uRadial > 0.002 ) {
          vec2 dir = ( uCenter - uv ) * uRadial * 0.16;
          float j = hash( gl_FragCoord.xy + fract( uTime ) * 61.0 );
          c = vec3( 0.0 );
          for ( int i = 0; i < 10; i++ ) c += fetch( uv + dir * ( ( float( i ) + j ) / 10.0 ) );
          c /= 10.0;
        } else
        #endif
        c = fetch( uv );
        c += texture( tBloom, uv ).rgb * uBloom;
        c *= uExposure;
        float L = luma( c );
        c = max( mix( vec3( L ), c, uSat * uFxSat ), vec3( 0.0 ) );
        float t = smoothstep( 0.0, 0.9, L );
        c *= mix( vec3( 1.0 ), mix( uShadowTint, uHighTint, t ) * 1.35, uSplit );
        c = c * uGain + uLift * ( 1.0 - t );
        #ifdef EFFECTS
          c = pow( max( c, vec3( 0.0 ) ), 1.0 / uGamma );
        #endif
        c = tone( contrast( c, uContrast ) );
        // Corners look the same on every screen: a wider one only gets more of the untouched middle.
        vec2 q = vec2( max( abs( uv.x - 0.5 ) * uAspect - ( uAspect - 1.7778 ) * 0.5, 0.0 ) / 1.7778, uv.y - 0.5 );
        float v = dot( q, q );
        c *= 1.0 - smoothstep( 0.10, 0.62, v ) * min( uVignette + uLightsOut * 0.45, 0.95 );
        #ifdef EFFECTS
        // LIGHTS OUT closes the frame in with the owner's colour, printed as dots that grow into the corners.
        float rimmed = uLightsOut * smoothstep( 0.20, 0.56, v );
        if ( rimmed > 0.002 ) {
          vec2 dp = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * gl_FragCoord.xy / ( 8.0 * uPx );
          float dot2 = smoothstep( 0.14, -0.14, length( fract( dp ) - 0.5 ) * 1.4142 - sqrt( rimmed ) * 0.46 );
          c += uLightsColor * rimmed * ( 0.004 + 0.15 * dot2 );
        }
        #endif
        c = pow( max( c, vec3( 0.0 ) ), vec3( 1.0 / 2.2 ) );
        #ifdef EFFECTS
        if ( uLines > 0.01 ) {
          float white, m = focusLines( uv, uLines, floor( uTime * 24.0 ), white );
          c = mix( c, mix( vec3( 0.03, 0.025, 0.045 ), mix( vec3( 0.96, 0.94, 0.90 ), pow( uLightsColor, vec3( 0.4545 ) ) * 1.1, uLightsOut ), white ), m * 0.9 * min( 1.0, uLines * 2.5 ) );
        }
        #endif
        c = mix( c, vec3( 1.0 ), uFlash );
        outColor = vec4( clamp( c, 0.0, 1.0 ), 1.0 );
      }`;
    const gradeUniforms = {
      tScene: {
        value: null
      },
      tBloom: {
        value: null
      },
      uExposure: {
        value: 1
      },
      uBloom: {
        value: .6
      },
      uContrast: {
        value: 1
      },
      uSat: {
        value: 1
      },
      uSplit: {
        value: 0
      },
      uVignette: {
        value: .3
      },
      uTime: sharedSceneUniforms.uTime,
      uAspect: {
        value: 1.78
      },
      uPx: sharedSceneUniforms.uPx,
      uResolution: sharedSceneUniforms.uResolution,
      uLift: {
        value: new Vector3()
      },
      uGamma: {
        value: new Vector3(1, 1, 1)
      },
      uGain: {
        value: new Vector3(1, 1, 1)
      },
      uShadowTint: {
        value: new Color()
      },
      uHighTint: {
        value: new Color()
      },
      uRadial: {
        value: 0
      },
      uAb: {
        value: 0
      },
      uLines: {
        value: 0
      },
      uFlash: {
        value: 0
      },
      uFxSat: {
        value: 1
      },
      uCenter: {
        value: new Vector2(.5, .5)
      },
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor
    };
    this.grade = createScreenPass(gradeFragmentSource, gradeUniforms);
    this.gradeFx = createScreenPass(`#define EFFECTS
${gradeFragmentSource}`, gradeUniforms);
    const finishUniforms = {
      uGrain: {
        value: .1
      },
      uFade: {
        value: 0
      },
      uBars: {
        value: 0
      },
      uOutPx: {
        value: 1
      },
      tNoise: {
        value: createGrainTexture()
      },
      uShuffle: {
        value: new Vector4()
      }
    };
    this.finish = finishUniforms;
    const fxaaUniforms = {
      tSrc: {
        value: null
      },
      uTexel: {
        value: new Vector2()
      }
    };
    this.fxaa = createScreenPass(`${luminanceFragment}
void main() { outColor = vec4( smoothed(), 1.0 ); }`, fxaaUniforms);
    this.direct = createScreenPass(`${luminanceFragment}${finishGLSL}
void main() { outColor = vec4( finish( smoothed(), vUv ), 1.0 ); }`, {
      ...fxaaUniforms,
      ...finishUniforms
    });
    this.output = createScreenPass(`
      uniform sampler2D tSrc; uniform vec2 uSrc; uniform float uSharp;
      ${finishGLSL}
      void main() {
        // Catmull-Rom in five bilinear fetches.
        vec2 p = vUv * uSrc, k = floor( p - 0.5 ) + 0.5, f = p - k;
        vec2 w0 = f * ( -0.5 + f * ( 1.0 - 0.5 * f ) ), w1 = 1.0 + f * f * ( -2.5 + 1.5 * f ), w2 = f * ( 0.5 + f * ( 2.0 - 1.5 * f ) ), w3 = f * f * ( -0.5 + 0.5 * f );
        vec2 w12 = w1 + w2, t0 = ( k - 1.0 ) / uSrc, t3 = ( k + 2.0 ) / uSrc, t12 = ( k + w2 / w12 ) / uSrc, e = 1.0 / uSrc;
        vec3 n = texture( tSrc, vec2( t12.x, t0.y ) ).rgb, w = texture( tSrc, vec2( t0.x, t12.y ) ).rgb, m = texture( tSrc, t12 ).rgb, o = texture( tSrc, vec2( t3.x, t12.y ) ).rgb, s = texture( tSrc, vec2( t12.x, t3.y ) ).rgb;
        float kn = w12.x * w0.y, kw = w0.x * w12.y, km = w12.x * w12.y, ko = w3.x * w12.y, ks = w12.x * w3.y;
        vec3 c = clamp( ( n * kn + w * kw + m * km + o * ko + s * ks ) / ( kn + kw + km + ko + ks ), 0.0, 1.0 );
        // Contrast-limited sharpening: as much as the neighbours allow, never a halo. They are fetched again, one step away
        // from here in every direction: with the samples above, whose distance varies, edges throb while the picture slides.
        n = texture( tSrc, vUv - vec2( 0.0, e.y ) ).rgb; s = texture( tSrc, vUv + vec2( 0.0, e.y ) ).rgb; w = texture( tSrc, vUv - vec2( e.x, 0.0 ) ).rgb; o = texture( tSrc, vUv + vec2( e.x, 0.0 ) ).rgb;
        vec3 lo = min( min( n, s ), min( w, o ) ), hi = max( max( n, s ), max( w, o ) );
        vec3 a = min( lo, c ) / ( 4.0 * max( hi, c ) + 1e-4 ), b = ( 1.0 - max( hi, c ) ) / ( 4.0 * min( lo, c ) - 4.0 - 1e-4 );
        vec3 l3 = max( -a, b ); float lobe = max( -0.1875, min( max( l3.r, max( l3.g, l3.b ) ), 0.0 ) ) * uSharp;
        c = clamp( ( ( n + s + w + o ) * lobe + c ) / ( 4.0 * lobe + 1.0 ), 0.0, 1.0 );
        outColor = vec4( finish( c, vUv ), 1.0 );
      }`, {
      tSrc: {
        value: null
      },
      uSrc: {
        value: new Vector2(1, 1)
      },
      uSharp: {
        value: 0
      },
      ...finishUniforms
    });
    this.smaa = new SmaaOutputPass(finishUniforms);
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onBack);
    this.setLook(defaultCourtLook);
  }
  renderer;
  fx = createPostEffects();
  quality;
  spec;
  look = defaultCourtLook;
  dynamicScale = 1;
  onScene = null;
  mirrors = true;
  sceneRT;
  lost = false;
  onRestored = null;
  targets = [];
  mips = [];
  graded;
  smooth;
  scaled = false;
  down;
  up;
  grade;
  gradeFx;
  output;
  ink = new PosterPass(createScreenPass);
  light = new Color();
  smaa;
  fxaa;
  direct;
  cssW = 1;
  cssH = 1;
  dpr = 1;
  finish;
  nominal = 1;
  warmed = null;
  onLost = () => {
    this.lost = true;
  };
  onBack = () => {
    this.lost = false;
    this.warmed = null;
    this.targets = [];
    this.allocate();
    this.onRestored?.();
  };
  setQuality(quality) {
    this.quality = quality;
    this.spec = qualityPresets[quality];
    this.resize(this.cssW, this.cssH, this.dpr);
  }
  setLook(look) {
    this.look = look;
    const gradeUniforms = this.grade.material.uniforms;
    const grade = look.grade;
    gradeUniforms.uExposure.value = look.exposure;
    gradeUniforms.uBloom.value = look.bloom.strength;
    gradeUniforms.uContrast.value = grade.contrast;
    gradeUniforms.uSat.value = grade.saturation;
    gradeUniforms.uSplit.value = grade.split;
    gradeUniforms.uVignette.value = grade.vignette;
    this.finish.uGrain.value = grade.grain;
    gradeUniforms.uLift.value.fromArray(grade.lift);
    gradeUniforms.uGamma.value.fromArray(grade.gamma);
    gradeUniforms.uGain.value.fromArray(grade.gain);
    gradeUniforms.uShadowTint.value.set(grade.shadowTint);
    gradeUniforms.uHighTint.value.set(grade.highlightTint);
  }
  resize(cssWidth, cssHeight, devicePixelRatio2 = window.devicePixelRatio || 1) {
    this.cssW = Math.max(1, cssWidth);
    this.cssH = Math.max(1, cssHeight);
    this.dpr = devicePixelRatio2;
    const {
      w: canvasWidth,
      h: canvasHeight,
      scale: nominalScale
    } = fitResolution(this.spec, this.cssW, this.cssH, devicePixelRatio2, this.renderer.capabilities.maxTextureSize);
    this.nominal = nominalScale;
    const canvas = this.canvas;
    if (canvas.width !== canvasWidth || canvas.height !== canvasHeight) {
      this.renderer.setSize(canvasWidth, canvasHeight, false);
    }
    this.allocate();
  }
  setDynamicScale(scaleMultiplier) {
    if (!(Math.abs(scaleMultiplier - this.dynamicScale) < .001)) {
      this.dynamicScale = scaleMultiplier;
      this.allocate();
    }
  }
  get renderScale() {
    return Math.min(1, Math.max(.35, this.nominal * this.dynamicScale));
  }
  window(measureDisplay) {
    return measureDisplay(this.cssW, this.cssH, this.dpr);
  }
  allocate() {
    const renderWidth = Math.max(2, Math.round(this.canvas.width * this.renderScale));
    const renderHeight = Math.max(2, Math.round(this.canvas.height * this.renderScale));
    sharedSceneUniforms.uResolution.value.set(renderWidth, renderHeight);
    sharedSceneUniforms.uPx.value = Math.max(.6, renderHeight / 1080);
    this.release();
    this.mips = [];
    const sceneSamples = renderWidth * renderHeight > fullMsaaPixelLimit ? Math.min(this.spec.msaa, 4) : this.spec.msaa;
    this.sceneRT = new WebGLRenderTarget(renderWidth, renderHeight, {
      ...(this.spec.lean ? bloomTargetOptions : {
        type: HalfFloatType
      }),
      samples: sceneSamples,
      depthBuffer: true,
      stencilBuffer: false,
      resolveDepthBuffer: false
    });
    this.sceneRT.texture.name = "scene";
    for (let index16 = 0; index16 < this.spec.bloomLevels; index16++) {
      const value4 = this.spec.bloomStart + index16;
      const webGLRenderTarget = new WebGLRenderTarget(Math.max(2, renderWidth >> value4), Math.max(2, renderHeight >> value4), bloomTargetOptions);
      webGLRenderTarget.texture.name = "glow";
      this.mips.push(webGLRenderTarget);
    }
    this.graded = new WebGLRenderTarget(renderWidth, renderHeight, colorTargetOptions);
    this.graded.texture.name = "graded";
    this.targets = [this.sceneRT, ...this.mips, this.graded];
    this.scaled = renderWidth !== this.canvas.width || renderHeight !== this.canvas.height;
    if (this.scaled) {
      this.smooth = new WebGLRenderTarget(renderWidth, renderHeight, colorTargetOptions);
      this.smooth.texture.name = "smooth";
      this.targets.push(this.smooth);
    }
    if (this.spec.msaa > 0) {
      this.smaa.setSize(renderWidth, renderHeight);
    } else {
      this.smaa.setSize(1, 1);
    }
    const outputUniforms = this.output.material.uniforms;
    outputUniforms.uSrc.value.set(renderWidth, renderHeight);
    outputUniforms.uSharp.value = .55 + .35 * Math.min(1, (1 - this.renderScale) / .4);
    this.finish.uOutPx.value = Math.max(1, Math.round(this.canvas.height / 1300));
  }
  release() {
    for (const target of this.targets) {
      target.dispose();
    }
    this.targets = [];
  }
  get aspect() {
    return this.cssW / this.cssH;
  }
  warm() {
    return this.warmed ??= (async () => {
      const renderer = this.renderer;
      const camera = new Camera();
      const items = [this.down, this.up, this.grade, this.gradeFx, ...this.ink.passes, this.fxaa, this.direct, this.output];
      const webGLRenderTarget = new WebGLRenderTarget(4, 4, {
        depthBuffer: false
      });
      const geometry = items[0].mesh.geometry;
      const apply3 = (first, second) => {
        renderer.setRenderTarget(second);
        return renderer.compileAsync(first, camera);
      };
      const items2 = [...items.map(item31 => apply3(item31.mesh, webGLRenderTarget)), ...this.smaa.materials.map((item31, index16, values2) => apply3(new Mesh(geometry, item31), index16 < values2.length - 1 ? webGLRenderTarget : null))];
      renderer.setRenderTarget(null);
      await Promise.all(items2);
      if (!this.lost) {
        for (const item29 of items) {
          item29.render(renderer, webGLRenderTarget);
        }
        for (const item30 of [webGLRenderTarget, null]) {
          this.smaa.render(renderer, this.graded, item30);
        }
        webGLRenderTarget.dispose();
      }
    })().catch(() => {});
  }
  render(scene, camera) {
    if (this.lost) {
      return;
    }
    const renderer = this.renderer;
    renderer.info.reset();
    const effects = this.fx;
    if (effects.impact > 0 && effects.panel.star) {
      this.ink.draw(renderer, scene, effects.panel, effects.impactColor, effects.invert, this.sceneRT, this.graded);
      if (effects.print) {
        this.ink.paste(renderer, this.graded, effects.print);
        effects.print = null;
      }
      this.onScene?.();
      this.show();
      return;
    }
    renderer.setRenderTarget(this.sceneRT);
    renderer.clear();
    const savedLightsColor = this.light.copy(sharedSceneUniforms.uLightsColor.value);
    sharedSceneUniforms.uLightsColor.value.multiplyScalar(1 - .6 * sharedSceneUniforms.uFlight.value);
    renderer.render(scene, camera);
    sharedSceneUniforms.uLightsColor.value.copy(savedLightsColor);
    this.onScene?.();
    this.post();
  }
  post() {
    const renderer = this.renderer;
    const downsampleUniforms = this.down.material.uniforms;
    let bloomSource = this.sceneRT;
    this.mips.forEach((item29, index17) => {
      downsampleUniforms.tSrc.value = bloomSource.texture;
      downsampleUniforms.uTexel.value.set(1 / bloomSource.width, 1 / bloomSource.height);
      downsampleUniforms.uFirst.value = index17 === 0 ? 1 : 0;
      downsampleUniforms.uThreshold.value = this.look.bloom.threshold;
      this.down.render(renderer, item29);
      bloomSource = item29;
    });
    const upsampleUniforms = this.up.material.uniforms;
    for (let index16 = this.mips.length - 1; index16 > 0; index16--) {
      const mip = this.mips[index16];
      upsampleUniforms.tSrc.value = mip.texture;
      upsampleUniforms.uTexel.value.set(1 / mip.width, 1 / mip.height);
      upsampleUniforms.uRadius.value = .8 + this.look.bloom.radius;
      upsampleUniforms.uWeight.value = .85;
      this.up.render(renderer, this.mips[index16 - 1]);
    }
    const gradeUniforms = this.grade.material.uniforms;
    const effects = this.fx;
    gradeUniforms.tScene.value = this.sceneRT.texture;
    gradeUniforms.tBloom.value = this.mips[0].texture;
    gradeUniforms.uAspect.value = this.aspect;
    gradeUniforms.uBloom.value = this.look.bloom.strength * (1 + sharedSceneUniforms.uLightsOut.value * .6) / Math.max(1, this.mips.length * .55);
    gradeUniforms.uRadial.value = effects.radial;
    gradeUniforms.uCenter.value.set(effects.radialX, effects.radialY);
    gradeUniforms.uAb.value = effects.aberration;
    gradeUniforms.uLines.value = effects.lines;
    gradeUniforms.uFlash.value = effects.flash;
    gradeUniforms.uFxSat.value = effects.saturation;
    (effects.radial > .002 || effects.aberration > 5e-4 || effects.lines > .01 || sharedSceneUniforms.uLightsOut.value > .002 || this.look.grade.gamma.some(item29 => item29 !== 1) ? this.gradeFx : this.grade).render(renderer, this.graded);
    this.show();
  }
  show() {
    const renderer = this.renderer;
    const effects = this.fx;
    this.finish.uFade.value = effects.fade;
    this.finish.uBars.value = effects.bars;
    const noiseOffset = value4 => Math.floor(sharedSceneUniforms.uTime.value * value4 % 1 * 256);
    this.finish.uShuffle.value.set(noiseOffset(71.3), noiseOffset(93.7), noiseOffset(37.1), noiseOffset(53.9));
    const antialiasTarget = this.scaled ? this.smooth : null;
    if (this.spec.msaa > 0) {
      this.smaa.render(renderer, this.graded, antialiasTarget);
    } else {
      const uniforms = this.fxaa.material.uniforms;
      uniforms.tSrc.value = this.graded.texture;
      uniforms.uTexel.value.set(1 / this.graded.width, 1 / this.graded.height);
      (antialiasTarget ? this.fxaa : this.direct).render(renderer, antialiasTarget);
    }
    if (antialiasTarget) {
      this.output.material.uniforms.tSrc.value = antialiasTarget.texture;
      this.output.render(renderer, null);
    }
  }
  dispose() {
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onBack);
    this.release();
    this.smaa.dispose();
    this.renderer.dispose();
  }
}

export { CourtLighting, Graphics, createScreenPass, defaultCourtLook, fitResolution, lightsOutGlow, neutralGrade, posterAspect, qualityPresets, sharedSceneUniforms }
