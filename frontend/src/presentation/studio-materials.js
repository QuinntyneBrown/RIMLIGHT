// Preview studio, menu stage, roster layout and portraits. See issues 080.

import { AdditiveBlending, Color, FrontSide, MeshBasicMaterial, MeshStandardMaterial, NormalBlending, Vector2 } from 'three'
import { lightsOutGlow, sharedSceneUniforms } from '../render/graphics.js'

const studioNoiseGLSL = `
  float rlHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  float rlNoise( vec3 x ) {
    vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( mix( rlHash( i ), rlHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( rlHash( i + vec3( 0, 1, 0 ) ), rlHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                mix( mix( rlHash( i + vec3( 0, 0, 1 ) ), rlHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( rlHash( i + vec3( 0, 1, 1 ) ), rlHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
  }
  float rlFbm( vec3 p ) { return rlNoise( p ) * 0.55 + rlNoise( p * 2.03 + 7.1 ) * 0.28 + rlNoise( p * 4.1 + 3.7 ) * 0.17; }`;
const stageNoiseGLSL = studioNoiseGLSL;
function createStageMaterial(options2 = {}) {
  const meshStandardMaterial = new MeshStandardMaterial({
    color: options2.color ?? "#ffffff",
    map: options2.map ?? null,
    normalMap: options2.normalMap ?? null,
    roughness: options2.roughness ?? .85,
    metalness: options2.metalness ?? 0,
    vertexColors: options2.vertexColors ?? false,
    side: options2.side ?? FrontSide,
    transparent: options2.transparent ?? false,
    opacity: options2.opacity ?? 1,
    alphaTest: options2.alphaTest ?? 0,
    flatShading: options2.flat ?? false,
    emissive: options2.emissive ?? "#000000",
    emissiveMap: options2.emissiveMap ?? null,
    emissiveIntensity: options2.emissiveIntensity ?? 1
  });
  if (options2.normalScale !== undefined) {
    meshStandardMaterial.normalScale.setScalar(options2.normalScale);
  }
  const value = options2.paint ?? .3;
  const matches = options2.groundTint !== undefined;
  const options3 = {
    uPaint: {
      value
    },
    uPaintScale: {
      value: 1 / (options2.paintScale ?? 1.6)
    },
    uGroundTint: {
      value: new Color(options2.groundTint ?? "#000000")
    },
    uGround: {
      value: new Vector2(options2.groundHeight ?? 1.2, options2.groundAmount ?? .6)
    }
  };
  meshStandardMaterial.userData.env = options3;
  meshStandardMaterial.onBeforeCompile = material => {
    Object.assign(material.uniforms, options3, {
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
${studioNoiseGLSL}`).replace("#include <color_fragment>", `#include <color_fragment>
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
function createNeonMaterial(options2 = {}) {
  const meshBasicMaterial = new MeshBasicMaterial({
    color: options2.color ?? "#ffffff",
    map: options2.map ?? null,
    vertexColors: options2.vertexColors ?? false,
    transparent: options2.transparent ?? !!options2.additive,
    opacity: options2.opacity ?? 1,
    blending: options2.additive ? AdditiveBlending : NormalBlending,
    side: options2.side ?? FrontSide,
    depthWrite: options2.depthWrite ?? !options2.additive,
    fog: options2.fog ?? true,
    alphaTest: options2.alphaTest ?? 0,
    toneMapped: false
  });
  const options3 = {
    uGlow: {
      value: options2.intensity ?? 1
    },
    uSurvive: {
      value: options2.survives ?? lightsOutGlow
    }
  };
  meshBasicMaterial.userData.glow = options3;
  meshBasicMaterial.onBeforeCompile = material => {
    Object.assign(material.uniforms, options3, {
      uLightsOut: sharedSceneUniforms.uLightsOut
    });
    material.fragmentShader = material.fragmentShader.replace("#include <common>", `#include <common>
uniform float uGlow, uSurvive, uLightsOut;`).replace("#include <opaque_fragment>", `outgoingLight *= uGlow * mix( 1.0, uSurvive, uLightsOut );
#include <opaque_fragment>`);
  };
  meshBasicMaterial.customProgramCacheKey = () => "glow";
  return meshBasicMaterial;
}
const setStageGlow = (material, intensity2) => {
  const glow = material.userData.glow;
  if (glow) {
    glow.uGlow.value = intensity2;
  }
};

export { createNeonMaterial, createStageMaterial, setStageGlow, stageNoiseGLSL }
