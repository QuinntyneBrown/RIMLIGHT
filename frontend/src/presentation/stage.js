// Preview studio, menu stage, roster layout and portraits. See issues 080.

import { CourtLighting, defaultCourtLook, lightsOutGlow, neutralGrade, sharedSceneUniforms } from '../render/graphics.js'
import { AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DataTexture, FrontSide, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, MirroredRepeatWrapping, NormalBlending, OrthographicCamera, PerspectiveCamera, PlaneGeometry, PointLight, Points, RingGeometry, SRGBColorSpace, Scene, ShaderMaterial, TextureLoader, TorusGeometry, Vector2, Vector3 } from 'three'
import { clamp, damp, lerp } from '../match/math.js'
import { teamLights } from '../catalog/rules.js'
import { createAthleteAnimator } from '../animation/frame.js'
import { createBasketball } from './ball.js'
import { crews, roster } from '../catalog/roster.js'
import { AthleteModelPool } from '../athletes/pool.js'
import { teamPalette } from './teams.js'
import { frameSettings1, waitForStageFrame } from '../app/frame.js'
import { resetPostEffects, warmUpScene } from './warmup.js'
import { buildAthleteModel } from '../athletes/model.js'
import { renderPortrait } from '../athletes/portrait-renderer.js'

const stageSettings1 = {
  w: 512,
  h: 640
};
// Build the document-relative WebP path used to preload built-in portraits after stage preparation and to display them by athlete ID.
const rosterPortraitPath = athleteId => `./img/portraits/${athleteId}.webp`;
// Build one document-relative WebP path per court ID for image preloading, menu artwork and the preview texture loader.
const courtPreviewPath = courtId => `./img/courts/${courtId}.webp`;
const stageSettings2 = {
  ...defaultCourtLook,
  bloom: {
    strength: .12,
    threshold: .95,
    radius: .6
  },
  grade: {
    ...neutralGrade,
    contrast: 1,
    saturation: 1,
    split: 0,
    vignette: .3,
    grain: .1
  }
};
// Cache preview textures by court ID and start a sweep to the requested texture only once it is available and the previous transition has finished.
class CourtPreviewBackdrop {
  constructor(graphics) {
    this.gfx = graphics;
    const placeholderTexture = new DataTexture(new Uint8Array([11, 10, 18, 255]), 1, 1);
    placeholderTexture.colorSpace = SRGBColorSpace;
    placeholderTexture.needsUpdate = true;
    this.mat = new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tA: {
          value: placeholderTexture
        },
        tB: {
          value: placeholderTexture
        },
        uMix: {
          value: 1
        },
        uAspect: {
          value: 1.78
        },
        uZoomA: {
          value: 1
        },
        uZoomB: {
          value: 1
        },
        uPan: {
          value: new Vector2()
        },
        uShift: {
          value: 0
        }
      },
      vertexShader: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }",
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D tA, tB; uniform float uMix, uAspect, uZoomA, uZoomB, uShift; uniform vec2 uPan;
        vec2 cover( float zoom ) {
          vec2 q = vUv - 0.5; q.x -= uShift;
          float k = uAspect / ( 16.0 / 9.0 );
          q *= k > 1.0 ? vec2( 1.0, 1.0 / k ) : vec2( k, 1.0 );
          return q / zoom + 0.5 + uPan;
        }
        void main() {
          // The new place arrives behind a sweep of light.
          float edge = smoothstep( 0.0, 0.22, uMix * 1.3 - vUv.x * 0.9 - ( 1.0 - vUv.y ) * 0.18 );
          vec3 c = mix( texture2D( tA, cover( uZoomA ) ).rgb, texture2D( tB, cover( uZoomB ) ).rgb, edge );
          c += vec3( 1.0, 0.62, 0.28 ) * edge * ( 1.0 - edge ) * 1.6 * step( uMix, 0.999 );
          gl_FragColor = vec4( c, 1.0 );
        }`
    });
    const screenQuad = new Mesh(new PlaneGeometry(2, 2), this.mat);
    screenQuad.frustumCulled = false;
    this.scene.add(screenQuad);
  }
  cache = new Map();
  loader = new TextureLoader();
  scene = new Scene();
  cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  mat;
  want = null;
  shown = null;
  mix = 1;
  age = 0;
  shift = 0;
  show(courtId) {
    this.gfx.setLook(stageSettings2);
    if (this.want !== courtId) {
      this.want = courtId;
      if (!this.cache.has(courtId)) {
        this.loader.load(courtPreviewPath(courtId), value4 => {
          value4.colorSpace = SRGBColorSpace;
          value4.wrapS = value4.wrapT = MirroredRepeatWrapping;
          value4.anisotropy = 4;
          this.cache.set(courtId, value4);
        }, undefined, () => {});
      }
    }
  }
  update(deltaSeconds, leftInset, rightInset, pointerX, pointerY) {
    const uniforms = this.mat.uniforms;
    const requestedTexture = this.want ? this.cache.get(this.want) : undefined;
    if (requestedTexture && this.want !== this.shown && this.mix >= 1) {
      uniforms.tA.value = uniforms.tB.value;
      uniforms.uZoomA.value = uniforms.uZoomB.value;
      uniforms.tB.value = requestedTexture;
      this.shown = this.want;
      this.mix = 0;
      this.age = 0;
    }
    this.mix = Math.min(1, this.mix + deltaSeconds * 2.4);
    this.age += deltaSeconds;
    uniforms.uMix.value = this.mix;
    uniforms.uZoomB.value = 1.06 + Math.min(.1, this.age * .006);
    uniforms.uPan.value.set(Math.sin(this.age * .09) * .012 + pointerX * .006, pointerY * -.006);
    this.shift = damp(this.shift, (leftInset - rightInset) * .18, 5, deltaSeconds);
    uniforms.uShift.value = this.shift;
    uniforms.uAspect.value = this.gfx.aspect;
  }
  render() {
    this.gfx.render(this.scene, this.cam);
  }
}
const stageSource1 = `
  float rlHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  float rlNoise( vec3 x ) {
    vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( mix( rlHash( i ), rlHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( rlHash( i + vec3( 0, 1, 0 ) ), rlHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                mix( mix( rlHash( i + vec3( 0, 0, 1 ) ), rlHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( rlHash( i + vec3( 0, 1, 1 ) ), rlHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
  }
  float rlFbm( vec3 p ) { return rlNoise( p ) * 0.55 + rlNoise( p * 2.03 + 7.1 ) * 0.28 + rlNoise( p * 4.1 + 3.7 ) * 0.17; }`;
const stageValue1 = stageSource1;
function stageHelper1(items = {}) {
  const meshStandardMaterial = new MeshStandardMaterial({
    color: items.color ?? "#ffffff",
    map: items.map ?? null,
    normalMap: items.normalMap ?? null,
    roughness: items.roughness ?? .85,
    metalness: items.metalness ?? 0,
    vertexColors: items.vertexColors ?? false,
    side: items.side ?? FrontSide,
    transparent: items.transparent ?? false,
    opacity: items.opacity ?? 1,
    alphaTest: items.alphaTest ?? 0,
    flatShading: items.flat ?? false,
    emissive: items.emissive ?? "#000000",
    emissiveMap: items.emissiveMap ?? null,
    emissiveIntensity: items.emissiveIntensity ?? 1
  });
  if (items.normalScale !== undefined) {
    meshStandardMaterial.normalScale.setScalar(items.normalScale);
  }
  const value = items.paint ?? .3;
  const matches = items.groundTint !== undefined;
  const options2 = {
    uPaint: {
      value
    },
    uPaintScale: {
      value: 1 / (items.paintScale ?? 1.6)
    },
    uGroundTint: {
      value: new Color(items.groundTint ?? "#000000")
    },
    uGround: {
      value: new Vector2(items.groundHeight ?? 1.2, items.groundAmount ?? .6)
    }
  };
  meshStandardMaterial.userData.env = options2;
  meshStandardMaterial.onBeforeCompile = material => {
    Object.assign(material.uniforms, options2, {
      uLightsOut: sharedSceneUniforms.uLightsOut
    });
    material.vertexShader = material.vertexShader.replace("#include <common>", `#include <common>
varying vec3 vRlWorld;`).replace("#include <project_vertex>", `#include <project_vertex>
        {
          vec4 rlW = vec4( transformed, 1.0 );
          #ifdef USE_INSTANCING
            rlW = instanceMatrix * rlW;
          #endif
          vRlWorld = ( modelMatrix * rlW ).xyz;
        }`);
    material.fragmentShader = material.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vRlWorld;
uniform float uPaint, uPaintScale, uLightsOut;
uniform vec3 uGroundTint;
uniform vec2 uGround;
${stageSource1}`).replace("#include <color_fragment>", `#include <color_fragment>
        if ( uPaint > 0.0 ) {
          vec3 q = vRlWorld * uPaintScale;
          float big = rlFbm( q );
          float streak = rlNoise( vec3( q.x * 5.0, q.y * 1.3, q.z * 5.0 ) + 11.0 );
          float v = ( big - 0.5 ) * 1.1 + ( streak - 0.5 ) * 0.35;
          diffuseColor.rgb *= 1.0 + v * uPaint;
          // Lighter strokes drift warm, darker ones cool.
          diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * ( v > 0.0 ? vec3( 1.06, 1.0, 0.93 ) : vec3( 0.93, 0.98, 1.08 ) ), uPaint );
        }
        ${matches ? "diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * uGroundTint * 1.6, ( 1.0 - smoothstep( 0.0, uGround.x, vRlWorld.y + ( rlNoise( vRlWorld * 2.3 ) - 0.5 ) * uGround.x * 0.7 ) ) * uGround.y );" : ""}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance *= mix( 1.0, ${lightsOutGlow.toFixed(3)}, uLightsOut );`);
  };
  meshStandardMaterial.customProgramCacheKey = () => `env:${matches ? 1 : 0}`;
  return meshStandardMaterial;
}
function stageHelper2(items = {}) {
  const meshBasicMaterial = new MeshBasicMaterial({
    color: items.color ?? "#ffffff",
    map: items.map ?? null,
    vertexColors: items.vertexColors ?? false,
    transparent: items.transparent ?? !!items.additive,
    opacity: items.opacity ?? 1,
    blending: items.additive ? AdditiveBlending : NormalBlending,
    side: items.side ?? FrontSide,
    depthWrite: items.depthWrite ?? !items.additive,
    fog: items.fog ?? true,
    alphaTest: items.alphaTest ?? 0,
    toneMapped: false
  });
  const options2 = {
    uGlow: {
      value: items.intensity ?? 1
    },
    uSurvive: {
      value: items.survives ?? lightsOutGlow
    }
  };
  meshBasicMaterial.userData.glow = options2;
  meshBasicMaterial.onBeforeCompile = material => {
    Object.assign(material.uniforms, options2, {
      uLightsOut: sharedSceneUniforms.uLightsOut
    });
    material.fragmentShader = material.fragmentShader.replace("#include <common>", `#include <common>
uniform float uGlow, uSurvive, uLightsOut;`).replace("#include <opaque_fragment>", `outgoingLight *= uGlow * mix( 1.0, uSurvive, uLightsOut );
#include <opaque_fragment>`);
  };
  meshBasicMaterial.customProgramCacheKey = () => "glow";
  return meshBasicMaterial;
}
const stageHelper3 = (first, value) => {
  const glow = first.userData.glow;
  if (glow) {
    glow.uGlow.value = value;
  }
};
const stageSettings3 = {
  key: {
    color: "#fff0dc",
    intensity: 3.1,
    dir: [-.42, .55, 1]
  },
  fill: {
    color: "#a9bcff",
    intensity: .45,
    dir: [.9, .3, .5]
  },
  hemi: {
    sky: "#a3b2ee",
    ground: "#6b5260",
    intensity: 1.2
  },
  fog: {
    color: "#0d0b16",
    near: 9,
    far: 26
  },
  envIntensity: .3,
  rim: {
    color: "#7fa8ff",
    intensity: 1.3
  },
  exposure: 1.06,
  bloom: {
    strength: .58,
    threshold: .95,
    radius: .8
  },
  grade: {
    contrast: 1.08,
    saturation: 1.05,
    lift: [.004, .002, .012],
    gamma: [1, 1, 1],
    gain: [1, 1, 1],
    shadowTint: "#39406e",
    highlightTint: "#ffdcb0",
    split: .16,
    vignette: .42,
    grain: .16
  }
};
const stageLimit1 = 1.62;
const stageLimit2 = 1.62;
class StageController1 {
  scene = new Scene();
  lights;
  ringColor = new Color(teamLights.hot);
  ring = new Color(teamLights.hot);
  ringGoal = new Color(teamLights.hot);
  ringMat;
  haloMat;
  ringLight = new PointLight("#ff8a1f", 0, 12, 1.6);
  wall;
  lamps = [];
  motes;
  power = 1;
  flick = 1;
  constructor(value4) {
    const group = this.scene;
    this.lights = new CourtLighting(group, Math.min(value4, 2048));
    const camera = this.lights.key.shadow.camera;
    camera.left = -6;
    camera.right = 6;
    camera.top = 5;
    camera.bottom = -3;
    this.lights.setLook(stageSettings3);
    const mesh = new Mesh(new CircleGeometry(22, 96), stageHelper1({
      color: "#2b2937",
      roughness: .62,
      paint: .55,
      paintScale: 1.1
    }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    group.add(mesh);
    const value5 = stageHelper1({
      color: "#b9b2a6",
      roughness: .9,
      paint: .9,
      paintScale: .35
    });
    value5.polygonOffset = true;
    value5.polygonOffsetFactor = -2;
    const apply3 = (x, y = 0, z = 0) => {
      const mesh7 = new Mesh(x, value5);
      mesh7.rotation.x = -Math.PI / 2;
      mesh7.position.set(y, .004, z);
      mesh7.receiveShadow = true;
      group.add(mesh7);
    };
    apply3(new RingGeometry(1.7, 1.76, 128));
    apply3(new RingGeometry(6.2, 6.27, 160, 1, Math.PI * .05, Math.PI * .9), 0, 3.4);
    apply3(new PlaneGeometry(24, .06), 0, -1.9);
    this.ringMat = stageHelper2({
      color: "#ffffff",
      intensity: 4.2,
      fog: false
    });
    const mesh2 = new Mesh(new TorusGeometry(stageLimit2, .021, 12, 160), this.ringMat);
    mesh2.position.set(0, stageLimit1, -1.55);
    group.add(mesh2);
    this.haloMat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
      uniforms: {
        uColor: {
          value: this.ring
        },
        uPower: {
          value: 1
        },
        uR: {
          value: stageLimit2
        }
      },
      vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
      fragmentShader: `
        varying vec2 vP; uniform vec3 uColor; uniform float uPower, uR;
        void main() {
          float d = abs( length( vP ) - uR );
          float g = 0.20 * exp( -d * 2.6 ) + 0.45 * exp( -d * 14.0 );
          gl_FragColor = vec4( uColor * g * uPower * smoothstep( 3.6, 2.2, length( vP ) ), 1.0 );
        }`
    });
    const mesh3 = new Mesh(new PlaneGeometry(7.4, 7.4), this.haloMat);
    mesh3.position.set(0, stageLimit1, -1.58);
    group.add(mesh3);
    this.ringLight.position.set(0, .45, -1.75);
    group.add(this.ringLight);
    for (const item29 of [-1, 1]) {
      const color = item29 < 0 ? teamLights.hot : teamLights.cold;
      const tube = stageHelper2({
        color,
        intensity: 3.4,
        fog: false
      });
      const mesh4 = new Mesh(new CapsuleGeometry(.035, 4.6, 6, 12), tube);
      mesh4.position.set(item29 * 5, 2.5, -2.7);
      group.add(mesh4);
      const mesh5 = new Mesh(new BoxGeometry(.16, 5.4, .1), stageHelper1({
        color: "#16151d",
        roughness: .5,
        metalness: .6
      }));
      mesh5.position.set(item29 * 5, 2.6, -2.82);
      group.add(mesh5);
      const light = new PointLight(color, stageLimit3, 15, 1.7);
      light.position.set(item29 * 4.7, 2.7, -2);
      group.add(light);
      this.lamps.push({
        tube,
        light
      });
    }
    this.wall = new ShaderMaterial({
      side: BackSide,
      fog: false,
      depthWrite: false,
      uniforms: {
        uTime: sharedSceneUniforms.uTime,
        uRing: {
          value: this.ring
        },
        uPower: {
          value: 1
        },
        uHot: {
          value: new Color(teamLights.hot)
        },
        uCold: {
          value: new Color(teamLights.cold)
        }
      },
      vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
      fragmentShader: `
        varying vec3 vP; uniform float uTime, uPower; uniform vec3 uRing, uHot, uCold;
        ${stageValue1}
        void main() {
          float a = atan( vP.x, -vP.z );
          vec2 q = vec2( a * 14.0, vP.y );
          float n = rlFbm( vec3( q * 0.22, uTime * 0.025 ) );
          float l = ( q.x + 5.3 ) * 0.30, r = ( q.x - 5.3 ) * 0.30;
          float lamp = exp( -l * l ), arc = exp( -r * r );
          float up = exp( -max( vP.y, 0.0 ) * 0.16 );
          vec2 cell = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * q * 5.2;
          float dotR = length( fract( cell ) - 0.5 );
          float tone = clamp( ( 0.18 + 0.62 * n ) * up + 0.35 * ( lamp + arc ) * up, 0.0, 1.0 );
          float ink = smoothstep( 0.02, -0.02, dotR - tone * 0.46 );
          vec3 base = mix( vec3( 0.0045, 0.004, 0.0085 ), vec3( 0.014, 0.013, 0.026 ), ink );
          base += ( uHot * lamp + uCold * arc ) * up * ( 0.010 + 0.055 * ink );
          base += uRing * uPower * exp( -length( q - vec2( 0.0, 1.8 ) ) * 0.42 ) * ( 0.008 + 0.05 * ink );
          gl_FragColor = vec4( base, 1.0 );
        }`
    });
    const mesh6 = new Mesh(new CylinderGeometry(14, 14, 16, 96, 1, true), this.wall);
    mesh6.position.y = 6;
    mesh6.renderOrder = -10;
    group.add(mesh6);
    const value6 = 220;
    const float32Array = new Float32Array(value6 * 3);
    const float32Array2 = new Float32Array(value6);
    let result2 = 7;
    const apply4 = () => (result2 = result2 * 16807 % 2147483647) / 2147483647;
    for (let index16 = 0; index16 < value6; index16++) {
      float32Array[index16 * 3] = (apply4() - .5) * 11;
      float32Array[index16 * 3 + 1] = apply4() * 4;
      float32Array[index16 * 3 + 2] = -2.2 + apply4() * 5;
      float32Array2[index16] = apply4();
    }
    const bufferGeometry = new BufferGeometry();
    bufferGeometry.setAttribute("position", new BufferAttribute(float32Array, 3));
    bufferGeometry.setAttribute("aSeed", new BufferAttribute(float32Array2, 1));
    this.motes = new Points(bufferGeometry, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: sharedSceneUniforms.uTime,
        uPx: sharedSceneUniforms.uPx,
        uHot: {
          value: new Color(teamLights.hot)
        },
        uCold: {
          value: new Color(teamLights.cold)
        }
      },
      vertexShader: `
        attribute float aSeed; uniform float uTime, uPx; uniform vec3 uHot, uCold; varying vec3 vC;
        void main() {
          vec3 p = position;
          p.y = mod( p.y + uTime * ( 0.03 + aSeed * 0.05 ), 4.0 );
          p.x += sin( uTime * 0.3 + aSeed * 40.0 ) * 0.25;
          vC = mix( uHot, uCold, smoothstep( -3.0, 3.0, p.x ) ) * ( 0.25 + 0.75 * fract( aSeed * 7.3 ) ) * smoothstep( 0.0, 0.5, p.y ) * smoothstep( 4.0, 3.0, p.y );
          vec4 mv = modelViewMatrix * vec4( p, 1.0 );
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uPx * ( 6.0 + aSeed * 12.0 ) / -mv.z;
        }`,
      fragmentShader: "varying vec3 vC; void main() { float d = length( gl_PointCoord - 0.5 ); gl_FragColor = vec4( vC * smoothstep( 0.5, 0.0, d ) * 0.7, 1.0 ); }"
    }));
    this.motes.frustumCulled = false;
    group.add(this.motes);
  }
  setLights(first, second) {
    this.lamps.forEach((item30, index16) => {
      item30.tube.color.set(index16 ? second : first);
      item30.light.color.set(index16 ? second : first);
    });
    for (const item29 of [this.wall, this.motes.material]) {
      item29.uniforms.uHot.value.set(first);
      item29.uniforms.uCold.value.set(second);
    }
  }
  setRing(first, second) {
    this.ringGoal.set(first);
    if (second) {
      this.flick = 0;
    }
  }
  update(first, second) {
    this.ring.lerp(this.ringGoal, 1 - Math.exp(-14 * first));
    this.ringColor.copy(this.ring).multiplyScalar(1.8);
    this.flick = Math.min(1, this.flick + first * 3.4);
    const flick = this.flick;
    const value4 = second ? .6 + .4 * flick : flick < .12 ? .9 : flick < .24 ? .15 : flick < .4 ? .75 : flick < .5 ? .3 : 1;
    this.power = damp(this.power, value4, 34, first);
    const value5 = 1 + Math.sin(sharedSceneUniforms.uTime.value * 23) * .008 + Math.sin(sharedSceneUniforms.uTime.value * 1.7) * .02;
    const value6 = this.power * value5;
    this.ringMat.color.copy(this.ring).lerp(stageObject1, .35);
    stageHelper3(this.ringMat, 4.2 * value6);
    this.haloMat.uniforms.uPower.value = value6;
    this.wall.uniforms.uPower.value = value6;
    this.ringLight.color.copy(this.ring);
    this.ringLight.intensity = 12 * value6;
    this.lamps.forEach((item29, index16) => {
      const value7 = 1 + Math.sin(sharedSceneUniforms.uTime.value * (1.1 + index16 * .4) + index16 * 2) * .03;
      item29.light.intensity = stageLimit3 * value7;
      stageHelper3(item29.tube, 3.4 * value7);
    });
  }
}
const stageObject1 = new Color("#ffffff");
const stageLimit3 = 16;
const stageLimit4 = 10;
const stageLimit5 = 14;
const stageLimit6 = 7;
const stageLimit7 = 11;
const stageLimit8 = 13;
const stageLimit9 = 4;
const stageLimit10 = .5;
const stageLimit11 = .5;
const stageLimit12 = 6;
const stageLimit13 = 6;
const stageTable1 = ["trovao", "thorn", "antenna", "orchid", "laststop", "breaker", "ledge", "riptide"];
class StageController2 {
  constructor(key, def, model, quick) {
    this.key = key;
    this.def = def;
    this.model = model;
    this.quick = quick;
    this.anim = createAthleteAnimator(model.rig, def);
    model.setShadow(true);
    let result2 = 0;
    const {
      rest
    } = model.rig;
    const seen = new Set();
    model.root.traverse(mesh => {
      const position = mesh.geometry?.attributes.position;
      if (!(!position || seen.has(position))) {
        seen.add(position);
        for (let index16 = 0; index16 < position.count; index16 += 5) {
          result2 = Math.max(result2, position.getY(index16));
        }
      }
    });
    this.hair = result2 - rest.hips.y - rest.spine.y - rest.chest.y - rest.neck.y - rest.head.y;
  }
  anim;
  ball = null;
  clip = "idle_ready";
  used = 0;
  on = 0;
  acts = 0;
  acted = null;
  vel = new Vector3();
  hair;
  place(group, y, z, w) {
    if (this.model.root.parent !== group) {
      group.add(this.model.root);
      if (this.quick && this.acted) {
        this.anim = createAthleteAnimator(this.model.rig, this.def);
      }
      this.anim.reset();
      this.on = 0;
      this.acted = null;
    }
    this.model.root.position.set(y, 0, z);
    this.model.root.rotation.y = w;
  }
  follow(value4) {
    const {
      root
    } = this.model;
    value4.model.root.parent.add(root);
    root.position.copy(value4.model.root.position);
    root.rotation.copy(value4.model.root.rotation);
    root.updateMatrixWorld(true);
    this.anim.reset();
    for (let index16 = Math.min(value4.acts, stageLimit13); index16 > 0; index16 -= .1) {
      this.anim.showcase(value4.clip, Math.min(index16, .1));
    }
    this.on = value4.on;
    this.acts = value4.acts;
    this.acted = this.clip = value4.clip;
    this.ball?.dispose();
    this.ball = value4.ball;
    value4.ball = null;
    value4.leave();
  }
  update(first, second) {
    this.on += first;
    if (this.acted !== this.clip) {
      this.acted = this.clip;
      this.acts = 0;
    }
    this.acts += first;
    this.anim.showcase(this.clip, first);
    this.model.root.updateMatrixWorld(true);
    this.model.setExpression(this.anim.expression);
    this.model.setGaze(second);
    this.model.update(first);
    const group = this.model.root.parent;
    if (this.anim.showsBall && group) {
      this.ball ??= createBasketball();
      if (this.ball.root.parent !== group) {
        group.add(this.ball.root);
      }
      this.ball.root.visible = true;
      this.ball.update(first, {
        pos: this.anim.ballPos,
        quat: this.anim.ballQuat,
        vel: this.vel,
        held: true,
        lights: sharedSceneUniforms.uLightsOut.value
      });
    } else {
      if (this.ball) {
        this.ball.root.visible = false;
      }
    }
  }
  leave() {
    this.model.root.removeFromParent();
    this.ball?.root.removeFromParent();
  }
  dispose() {
    this.leave();
    this.model.dispose();
    this.ball?.dispose();
  }
}
const stageObject2 = new WeakMap();
function stageHelper4(record) {
  let result = stageObject2.get(record);
  if (!result) {
    stageObject2.set(record, result = `${record.id}|${record.hand}|${JSON.stringify(record.body)}|${JSON.stringify(record.look)}`);
  }
  return result;
}
function stageHelper5(first, second) {
  const apply = record => roster.findIndex(record2 => record2.id === record.id);
  const value = apply(first);
  const value2 = second ? value - apply(second) : 0;
  if (value < 0) {
    return [];
  }
  return [...new Set([Math.abs(value2) > stageLimit12 ? 0 : value2, 1, -1, stageLimit12, -stageLimit12])].flatMap(value3 => value3 && roster[value + value3] ? [roster[value + value3]] : []);
}
// Prepare the title preview by building the featured athlete, loading The Underline during studio warmup and reporting progress up to 97 percent before the last frame wait.
class MenuStage {
  constructor(graphics, courtScene) {
    this.gfx = graphics;
    this.world = courtScene;
    this.studio = new StageController1(graphics.spec.shadow);
    this.backdrop = new CourtPreviewBackdrop(graphics);
    this.hero = roster.find(record => record.id === stageTable1[Math.floor(Math.random() * stageTable1.length)]) ?? roster[0];
    window.addEventListener("pointermove", pointer => {
      this.pointer.x = pointer.clientX / window.innerWidth * 2 - 1;
      this.pointer.y = pointer.clientY / window.innerHeight * 2 - 1;
    });
  }
  studio;
  backdrop;
  cam = new PerspectiveCamera(30, 16 / 9, .1, 400);
  pool = new Map();
  quick = new Map();
  green = new AthleteModelPool();
  scene = "none";
  p = {};
  clock = 0;
  aspect = 16 / 9;
  hero;
  focus = null;
  spin = 0;
  pointer = {
    x: 0,
    y: 0,
    sx: 0,
    sy: 0
  };
  view = {
    shift: 0,
    up: 0,
    dist: 7,
    x: 0,
    y: 1.05,
    h: 1.25,
    fov: 30,
    fresh: true
  };
  fade = 0;
  seen = [];
  near = [];
  later = [];
  making = true;
  lead = 0;
  ringOf;
  struck = stageLimit11;
  spare = createBasketball();
  crew = teamPalette(false);
  look = new Vector3();
  gaze = new Vector3();
  async prepare(reportProgress) {
    reportProgress(.08, "Waking up the crews");
    await waitForStageFrame();
    await this.build({
      def: this.hero,
      quick: false,
      slice: 30
    });
    reportProgress(.24, "Rewiring the lamps");
    await waitForStageFrame();
    const {
      scene: studioScene
    } = this.studio;
    const heroRoot = this.pool.get(stageHelper4(this.hero)).model.root;
    studioScene.add(heroRoot, this.spare.root);
    await warmUpScene(this.gfx, studioScene, this.cam, () => {
      studioScene.add(heroRoot);
      this.gfx.render(studioScene, this.cam);
      this.spare.root.removeFromParent();
    }, async () => {
      await this.world.load("underline");
      this.world.setDark(!this.p.lit, this.crew[0], true);
      reportProgress(.84, "Chalking the lines");
      await waitForStageFrame();
      if (this.scene === "none") {
        this.show("title", {
          lit: false
        });
      }
      this.frameTitle(0);
      this.cam.updateMatrixWorld(true);
      await warmUpScene(this.gfx, this.world.scene, this.cam, () => this.world.render(this.cam, true));
      reportProgress(.97, "Chalking the lines");
    });
    await waitForStageFrame();
  }
  show(sceneName, options2 = {}) {
    const sceneChanged = sceneName !== this.scene;
    const previousOptions = this.p;
    if (sceneChanged) {
      if (!(options2.focus && options2.focus.id === previousOptions.focus?.id && this.focus)) {
        this.clear();
        this.view.fresh = true;
        this.fade = sceneName === "none" ? 0 : 1;
      }
      this.scene = sceneName;
      this.clock = 0;
    }
    this.p = options2;
    if (sceneName !== "none") {
      if (sceneName === "title") {
        this.seen = [this.hero];
        this.later = options2.soon ?? [];
        if (sceneChanged) {
          this.world.apply();
          this.world.setDark(!options2.lit, this.crew[0], true);
        } else {
          if (options2.lit !== previousOptions.lit) {
            this.world.setDark(!options2.lit, this.crew[0]);
          }
        }
        return;
      }
      if (sceneName === "court") {
        if (options2.court) {
          this.backdrop.show(options2.court);
        }
        return;
      }
      if (sceneChanged) {
        this.gfx.setLook(stageSettings3);
        this.studio.lights.setLook(stageSettings3);
      }
      this.sync(previousOptions);
    }
  }
  relook() {
    if (this.scene === "court") {
      if (this.p.court) {
        this.backdrop.show(this.p.court);
      }
    } else {
      if (this.scene !== "none" && this.scene !== "title") {
        this.gfx.setLook(stageSettings3);
        this.studio.lights.setLook(stageSettings3);
      }
    }
  }
  resize(aspectRatio) {
    this.aspect = aspectRatio;
    this.view.fresh = true;
  }
  setLights(value4) {
    const crew = teamPalette(value4);
    if (crew[0] !== this.crew[0]) {
      this.crew = crew;
      this.studio.setLights(crew[0], crew[1]);
      if (this.scene === "title") {
        this.world.setDark(!this.p.lit, crew[0], true);
      }
    }
  }
  trim() {
    for (const item29 of [this.pool, this.quick]) {
      for (const [item30, item31] of item29) {
        if (item31.def !== this.hero) {
          if (item31 === this.focus) {
            this.focus = null;
          }
          item31.dispose();
          item29.delete(item30);
        }
      }
    }
  }
  actor(value4) {
    const value5 = stageHelper4(value4);
    const focus = this.pool.get(value5);
    const value6 = this.quick.get(value5);
    const value7 = focus ?? value6 ?? null;
    if (focus && value6) {
      if (value6.model.root.parent) {
        focus.follow(value6);
      }
      if (this.focus === value6) {
        this.focus = focus;
      }
      this.quick.delete(value5);
      value6.dispose();
    }
    if (value7) {
      value7.used = performance.now();
    }
    return value7;
  }
  get detail() {
    return Math.min(3, this.gfx.spec.detail + 1);
  }
  next() {
    const {
      seen,
      near,
      later
    } = this;
    const quick = this.detail > 1;
    const apply3 = value4 => !this.pool.has(stageHelper4(value4));
    const apply4 = value4 => apply3(value4) && !this.quick.has(stageHelper4(value4));
    let def = seen.find(apply4);
    if (def) {
      return {
        def,
        quick,
        slice: this.focus ? stageLimit7 : stageLimit8
      };
    }
    if (near.length && apply4(near[0])) {
      return {
        def: near[0],
        quick,
        slice: stageLimit6
      };
    }
    if (def = seen.find(apply3)) {
      return {
        def,
        quick: false,
        slice: seen.length > 1 ? stageLimit7 : stageLimit6
      };
    }
    if (def = near.find(apply4) ?? later.find(apply4)) {
      return {
        def,
        quick,
        slice: stageLimit9
      };
    }
    if (def = later.find(apply3)) {
      return {
        def,
        quick: false,
        slice: stageLimit9
      };
    }
    return null;
  }
  asked(value4) {
    if (value4.def === this.hero) {
      return true;
    }
    const value5 = this.next();
    return !!value5 && value5.quick === value4.quick && (stageHelper4(value5.def) === stageHelper4(value4.def) || value4.quick && value5.def.id === value4.def.id);
  }
  work() {
    const value4 = this.making ? null : this.next();
    if (value4) {
      this.build(value4);
    } else {
      if (!this.making && this.p.cast) {
        this.green.expect(this.p.cast, this.gfx.spec.detail);
      }
    }
  }
  async build(values2) {
    this.making = true;
    try {
      const detail = values2.quick ? this.detail - 2 : this.detail;
      const value4 = stageHelper4(values2.def);
      const target = values2.quick ? this.quick : this.pool;
      const value5 = await buildAthleteModel(values2.def, {
        detail
      }, values2.slice, () => this.asked(values2));
      if (!value5) {
        return;
      }
      const stageController2 = new StageController2(value4, values2.def, value5, values2.quick);
      stageController2.used = performance.now();
      target.set(value4, stageController2);
      this.tidy(this.pool, stageLimit4);
      this.tidy(this.quick, stageLimit5);
    } finally {
      this.making = false;
    }
  }
  async photo(value4) {
    let result2 = null;
    for (; !result2;) {
      for (; this.making || this.next();) {
        await waitForStageFrame();
      }
      this.making = true;
      try {
        result2 = await buildAthleteModel(value4, {
          detail: 3
        }, stageLimit9, () => !this.next());
      } finally {
        this.making = false;
      }
    }
    const {
      root
    } = result2;
    this.studio.scene.traverse(value5 => {
      if (value5.isPointLight) {
        root.add(new PointLight(0, 0));
      }
    });
    return renderPortrait(value4, result2, this.gfx.renderer, stageSettings1.w, stageSettings1.h);
  }
  tidy(lookup2, second) {
    const seen = new Set([...this.seen, ...this.near, ...this.later].map(stageHelper4));
    const values2 = [...lookup2.values()].filter(item29 => !item29.model.root.parent && !seen.has(item29.key)).sort((left, right) => left.used - right.used);
    for (; lookup2.size > second && values2.length;) {
      const value4 = values2.shift();
      lookup2.delete(value4.key);
      value4.dispose();
    }
  }
  clear() {
    for (const item29 of [this.pool, this.quick]) {
      for (const item30 of item29.values()) {
        item30.leave();
      }
    }
    this.focus = null;
    this.ringOf = undefined;
    this.seen = this.near = this.later = [];
  }
  get duel() {
    return this.p.hot?.length === 1 && this.p.cold?.length === 1;
  }
  lineup() {
    if (this.scene !== "select") {
      return [];
    }
    const items = [];
    const {
      duel
    } = this;
    const apply3 = (x, y, team) => x?.forEach((def, second) => {
      if (def) {
        items.push(duel ? {
          def,
          x: y * .64,
          z: 0,
          yaw: -y,
          team
        } : {
          def,
          x: y * (1.75 + second * .92),
          z: -.5 - second * .34,
          yaw: -y * .42,
          team
        });
      }
    });
    apply3(this.p.hot, -1, 0);
    apply3(this.p.cold, 1, 1);
    return items;
  }
  sync(value4) {
    const record = this.p.focus ?? null;
    const value5 = this.p.winners ?? [];
    const record2 = record ?? value5[0];
    const values2 = this.lineup().sort((left, right) => Math.abs(left.x) - Math.abs(right.x)).map(item31 => item31.def);
    this.seen = [...(record ? [record] : []), ...values2, ...value5];
    this.later = this.p.soon ?? [];
    if (record?.id !== value4.focus?.id || !this.near.length) {
      this.near = record && !values2.length ? stageHelper5(record, value4.focus ?? null) : [];
    }
    if (record2 && record2.id !== this.ringOf) {
      this.strike(record2, values2);
    }
    this.ringOf = record2?.id;
    if (this.focus?.def.id !== record?.id) {
      this.focus = null;
    }
    const seen = new Set(this.seen.map(stageHelper4));
    for (const item29 of [this.pool, this.quick]) {
      for (const item30 of item29.values()) {
        if (item30 !== this.focus && !seen.has(item30.key)) {
          item30.leave();
        }
      }
    }
  }
  strike(first, second) {
    const matches = this.struck >= stageLimit11;
    if (matches) {
      this.struck = 0;
    }
    this.studio.setRing((this.duel ? this.crew[second.indexOf(first)] : crews.find(record => record.id === first.crew)?.colors.primary) ?? this.crew[0], matches);
  }
  setFocus(value4) {
    const focus = this.actor(value4);
    const focus2 = this.focus;
    if (!(!focus || focus === focus2)) {
      if (focus2) {
        focus.follow(focus2);
      } else {
        this.spin = 0;
      }
      this.focus = focus;
    }
  }
  compose(first, point) {
    const value4 = this.p.insetL ?? 0;
    const value5 = this.p.insetR ?? 0;
    const point2 = this.view;
    const value6 = point2.fresh ? 1 : 1 - Math.exp(-6.5 * first);
    point2.fresh = false;
    point2.shift = lerp(point2.shift, (value4 - value5) / 2, value6);
    point2.up = lerp(point2.up, point.up ?? 0, value6);
    point2.dist = lerp(point2.dist, point.dist, value6);
    point2.x = lerp(point2.x, point.x, value6);
    point2.y = lerp(point2.y, point.y, value6);
    point2.h = lerp(point2.h, point.h, value6);
    point2.fov = lerp(point2.fov, point.fov, value6);
    const cam = this.cam;
    cam.fov = point2.fov;
    cam.aspect = this.aspect;
    cam.setViewOffset(1e3 * this.aspect, 1e3, -point2.shift * 1e3 * this.aspect, point2.up * 1e3, 1e3 * this.aspect, 1e3);
  }
  fit(x, y, z) {
    const maxValue = Math.max(.25, 1 - (this.p.insetL ?? 0) - (this.p.insetR ?? 0));
    const value4 = Math.tan(MathUtils.degToRad(z) / 2);
    return Math.max(y / 2 / value4, x / 2 / (value4 * this.aspect * maxValue));
  }
  frameTitle(value4) {
    const enabled2 = !!this.p.lit;
    const clock = this.clock;
    this.compose(value4, enabled2 ? {
      x: 0,
      y: 1.22,
      h: 1.45,
      dist: Math.max(5.6, this.fit(2.2, 0, 34)),
      fov: 34
    } : {
      x: 0,
      y: 1.3,
      h: 1.05,
      dist: 4.5,
      fov: 32
    });
    const view = this.view;
    const value5 = .34 + Math.sin(clock * .11) * .05 + this.pointer.sx * .045;
    this.look.set(frameSettings1.x, view.y, frameSettings1.z);
    this.cam.position.set(frameSettings1.x + Math.sin(value5) * view.dist * -1, view.h + Math.sin(clock * .17) * .03 - this.pointer.sy * .05, frameSettings1.z + Math.cos(value5) * view.dist);
    this.cam.lookAt(this.look);
  }
  aside(court, cast) {
    const {
      scene,
      p: value4
    } = this;
    const options2 = {
      court,
      cast
    };
    this.show("court", options2);
    return () => {
      if (this.p === options2) {
        this.show(scene, value4);
      }
    };
  }
  update(first, value4) {
    if (this.scene === "none") {
      return;
    }
    this.work();
    this.clock += first;
    const point = this.pointer;
    point.sx = damp(point.sx, point.x, 4, first);
    point.sy = damp(point.sy, point.y, 4, first);
    this.fade = Math.max(0, this.fade - first * 4.5);
    const fx = this.gfx.fx;
    resetPostEffects(fx);
    fx.fade = this.fade * this.fade;
    if (this.scene === "title") {
      const value5 = this.world.court ? this.actor(this.hero) : null;
      this.frameTitle(first);
      if (value5) {
        value5.clip = this.p.lit ? "dribble_show" : "idle_spin";
        value5.place(this.world.scene, frameSettings1.x, frameSettings1.z, .16);
        value5.model.setTeamLight(this.crew[0], this.p.lit ? 1.1 : 1.9);
        value5.update(first, null);
      }
      this.world.facts.names = ["RIMLIGHT", "RIMLIGHT"];
      this.world.update(first, value4, this.cam, this.p.lit ? .34 : .1);
      this.world.render(this.cam);
      return;
    }
    if (this.scene === "court") {
      this.backdrop.update(first, this.p.insetL ?? 0, this.p.insetR ?? 0, point.sx, point.sy);
      this.backdrop.render();
      return;
    }
    if (this.p.focus && !this.duel) {
      this.setFocus(this.p.focus);
    }
    this.struck += first;
    sharedSceneUniforms.uLightsOut.value = 0;
    sharedSceneUniforms.uTime.value = value4;
    if (this.scene === "podium") {
      this.podium(first);
    } else {
      if (this.duel) {
        this.faceOff(first);
      } else {
        this.select(first);
      }
    }
    this.studio.update(first, this.world.gentle);
    this.studio.lights.update(0);
    this.gfx.render(this.studio.scene, this.cam);
  }
  faceOff(value4) {
    const items = this.lineup();
    const index16 = items.findIndex(item30 => item30.def === this.p.focus);
    const items2 = items.map(item30 => this.actor(item30.def));
    this.lead = damp(this.lead, index16 < 0 ? 0 : index16 * 2 - 1, 7, value4);
    const value5 = Math.max(...items.map(item30 => item30.def.body.height)) + .12;
    const value6 = 1.5;
    const fov = 29;
    let result2 = 2.05;
    for (const item29 of items2) {
      if (item29?.model.root.parent) {
        result2 = Math.max(result2, (value5 - item29.model.rig.bones.head.getWorldPosition(this.look).y) / .4);
      }
    }
    this.compose(value4, {
      x: this.lead * .1,
      y: value6,
      h: 1.4,
      dist: this.fit(1.9, result2, fov),
      fov,
      up: .08 - (value5 - value6) / result2
    });
    const point = this.view;
    this.cam.position.set(point.x + this.pointer.sx * .3, point.h - this.pointer.sy * .08, point.dist);
    this.cam.lookAt(this.look.set(point.x, point.y, 0));
    items2.forEach((item30, index17) => {
      if (!item30) {
        return;
      }
      const point2 = items[index17];
      const value7 = items2[1 - index17];
      item30.clip = index17 === index16 ? "idle_ready" : "idle_cool";
      item30.place(this.studio.scene, point2.x, point2.z, point2.yaw);
      item30.model.setTeamLight(this.crew[point2.team], 1.6 + this.lead * (index17 ? 1.1 : -1.1) + this.lamp(item30));
      item30.update(value4, value7 && value7.model.root.parent ? value7.model.rig.bones.head.getWorldPosition(this.gaze) : null);
    });
  }
  select(value4) {
    const matches = this.scene === "locker";
    const {
      at
    } = this.p;
    const values2 = this.lineup();
    const matches2 = values2.length > 0;
    const value5 = this.p.focus?.body.height ?? 1.95;
    const ratio = (value5 - 1.65) / .5;
    const fov = matches || at ? 25 : 29;
    const focus = this.focus;
    let result2 = 0;
    let result3 = value5 * .85;
    let result4 = 0;
    if (focus && !matches2) {
      const {
        head,
        hips,
        footL,
        footR
      } = focus.model.rig.bones;
      result3 = head.getWorldPosition(this.look).y;
      if (at !== "face") {
        hips.getWorldPosition(this.look);
      }
      result2 = this.look.x + (at === "face" ? head.getWorldDirection(this.gaze).x * .1 : 0);
      if (at === "feet") {
        const value6 = footL.getWorldPosition(this.look).x;
        const value7 = footR.getWorldPosition(this.look).x;
        result2 = (value6 + value7) / 2;
        result4 = Math.abs(value6 - value7);
      }
    }
    const value8 = matches2 ? 6.6 : at === "face" ? matches ? .37 : .64 : at ? matches ? clamp(result4 + .34, .62, .92) : .95 : matches ? lerp(.8, .96, ratio) : 1.7;
    const value9 = at === "face" ? .66 : at ? .78 : matches ? value5 * .76 : 2.62;
    let dist = this.fit(value8, value9, fov);
    if (matches2) {
      dist = Math.min(dist, 13);
    }
    const value10 = this.p.insetB ?? 0;
    const value11 = value10 > 0 && !matches2 && !at;
    const value12 = 1 - value10 - .055;
    if (value11) {
      dist = this.fit(lerp(1.2, 1.42, ratio), (value5 + .2) / value12, fov);
    }
    const value13 = 2 * dist * Math.tan(MathUtils.degToRad(fov) / 2);
    const value14 = focus?.hair ?? .32;
    const value15 = at === "face" ? result3 + value14 / 2 - value13 * .1 : at ? .26 : value11 ? value5 * .5 + .07 : matches ? result3 + value14 - value13 * .455 : 1.12;
    this.compose(value4, {
      x: result2,
      y: value15,
      h: at === "feet" ? .66 : value11 ? 1.1 : matches || at ? value15 + .05 : 1.28,
      dist,
      fov,
      up: value11 ? (value10 - .055) / 2 : 0
    });
    const value16 = at ? .25 : 1;
    const point = this.view;
    this.cam.position.set(point.x + this.pointer.sx * .22 * value16, point.h - this.pointer.sy * .08 * value16, point.dist);
    this.cam.lookAt(this.look.set(point.x, point.y, 0));
    for (const item29 of values2) {
      const value17 = this.actor(item29.def);
      if (!(!value17 || value17 === this.focus)) {
        value17.clip = "idle_cool";
        value17.place(this.studio.scene, item29.x, item29.z, item29.yaw);
        value17.model.setTeamLight(this.crew[item29.team], 1.5 + this.lamp(value17));
        value17.update(value4, null);
      }
    }
    if (!focus) {
      return;
    }
    this.spin += value4 * (matches || at ? .28 : 0);
    const value18 = matches || at ? Math.sin(this.spin) * (at === "face" ? .3 : .55) - this.pointer.sx * (at ? .6 : .9) : -.12 + this.pointer.sx * .2;
    const value19 = (this.p.insetR ?? 0) > (this.p.insetL ?? 0) ? .22 : -.22;
    focus.clip = this.p.clip ?? "idle_ready";
    focus.place(this.studio.scene, 0, 0, value19 + value18);
    focus.model.setTeamLight(this.studio.ringColor, 1.35 + this.lamp(focus));
    focus.update(value4, this.gaze.copy(this.cam.position));
  }
  lamp(value4) {
    const value5 = this.world.gentle ? 0 : Math.max(0, 1 - value4.on / stageLimit10);
    return 5 * value5 * value5;
  }
  podium(value4) {
    this.compose(value4, {
      x: 0,
      y: 1.15,
      h: .95,
      dist: this.fit(3.2, 4, 30),
      fov: 30,
      up: .055
    });
    const view = this.view;
    this.cam.position.set(Math.sin(this.clock * .2) * .4 + this.pointer.sx * .2, view.h, view.dist);
    this.cam.lookAt(this.look.set(0, view.y, 0));
    this.p.winners?.forEach((first, second) => {
      const value5 = this.actor(first);
      if (!value5) {
        return;
      }
      const value6 = (second === 0 ? 0 : second === 1 ? -1 : 1) * .95;
      value5.clip = this.p.clip ?? "win";
      value5.place(this.studio.scene, value6, second === 0 ? .25 : -.25, -value6 * .24);
      value5.model.setTeamLight(this.studio.ringColor, 1.4 + this.lamp(value5));
      value5.update(value4, null);
    });
  }
}

export { MenuStage, courtPreviewPath, rosterPortraitPath, stageHelper1, stageHelper2 }
