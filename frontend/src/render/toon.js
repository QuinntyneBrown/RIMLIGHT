// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { BackSide, Color, FrontSide, MeshBasicMaterial, MeshToonMaterial, Vector2, Vector3 } from 'three'
import { sharedSceneUniforms } from './graphics.js'

const sharedToonUniforms = () => ({
  uTeamRim: {
    value: new Color("#ffffff")
  },
  uTeamRimStrength: {
    value: 0
  },
  uFlash: {
    value: 0
  },
  uFlashColor: {
    value: new Color("#ffffff")
  },
  uFrost: {
    value: 0
  }
});
const frostGLSL = `
  if ( uFrost > 0.0 ) {
    float cold = dot( outgoingLight, vec3( 0.299, 0.587, 0.114 ) ), brink = 1.0 - facing;
    vec3 ice = vec3( 0.26, 0.80, 1.55 ) * ( cold * 1.25 + 0.06 ) + vec3( 0.26, 0.62, 0.95 ) * ( cold * 1.2 + 0.08 ) * brink * brink;
    outgoingLight = mix( outgoingLight, ice, 0.86 * uFrost );
  }`;
// Patch toon lighting with halftone, rims, frost and flash, caching uniform and vertex surface variants separately.
function createToonMaterial(options2 = {}, shared = sharedToonUniforms()) {
  const material = new MeshToonMaterial({
    color: options2.color ?? "#ffffff",
    map: options2.map ?? null,
    normalMap: options2.normalMap ?? null,
    emissive: options2.emissive ?? "#000000",
    emissiveMap: options2.emissiveMap ?? null,
    emissiveIntensity: options2.emissiveIntensity ?? 1,
    vertexColors: options2.vertexColors ?? false,
    side: options2.side ?? FrontSide,
    transparent: options2.transparent ?? false,
    alphaTest: options2.alphaTest ?? 0
  });
  const surfaceUniforms2 = {
    uRimMul: {
      value: options2.rim ?? 1
    },
    uSurf: {
      value: new Vector3(options2.spec ?? .12, options2.gloss ?? .4, options2.skin ?? 0)
    },
    uHalftone: {
      value: options2.halftone ?? .55
    }
  };
  material.userData.toon = {
    ...surfaceUniforms2,
    shared
  };
  const useVertexSurface = !!options2.surf;
  material.onBeforeCompile = material2 => {
    Object.assign(material2.uniforms, surfaceUniforms2, shared, {
      uTime: sharedSceneUniforms.uTime,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uPx: sharedSceneUniforms.uPx,
      uEnvRim: sharedSceneUniforms.uEnvRim,
      uEnvRimStrength: sharedSceneUniforms.uEnvRimStrength
    });
    if (useVertexSurface) {
      material2.vertexShader = material2.vertexShader.replace("#include <common>", `#include <common>
attribute vec3 aSurf;
varying vec3 vSurf;`).replace("#include <begin_vertex>", `#include <begin_vertex>
vSurf = aSurf;`);
    }
    material2.fragmentShader = material2.fragmentShader.replace("#include <common>", `#include <common>
        uniform float uTime, uLightsOut, uPx, uRimMul, uHalftone, uTeamRimStrength, uEnvRimStrength, uFlash, uFrost;
        uniform vec3 uTeamRim, uEnvRim, uSurf, uFlashColor;
        ${useVertexSurface ? "varying vec3 vSurf;" : ""}
        vec3 gSurf;`).replace("#include <gradientmap_pars_fragment>", `
        // Rotated screen-space dot grid, 0 at dot centres .. 1 between them.
        float rlDots( vec2 px, float cell ) {
          vec2 p = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * px / cell;
          return length( fract( p ) - 0.5 ) * 1.4142;
        }
        vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
          float d = dot( normal, lightDirection );
          float lit = smoothstep( 0.0, 0.055, d );
          float high = smoothstep( 0.50, 0.56, d );
          // Halftone: dots of light spill across the terminator and shrink into the shadow.
          float band = smoothstep( -0.42, 0.0, d ) * ( 1.0 - lit );
          float dots = 1.0 - smoothstep( band * 0.92 - 0.12, band * 0.92 + 0.02, rlDots( gl_FragCoord.xy, 5.0 * uPx ) );
          float tone = lit * 0.84 + high * 0.16 + dots * band * uHalftone;
          // Skin keeps a warm fringe where light meets shadow.
          float fringe = gSurf.z * smoothstep( -0.30, 0.02, d ) * ( 1.0 - smoothstep( 0.02, 0.30, d ) );
          return vec3( tone ) + fringe * vec3( 0.20, 0.035, 0.01 );
        }`).replace("#include <lights_toon_pars_fragment>", `
        varying vec3 vViewPosition;
        struct ToonMaterial { vec3 diffuseColor; };
        void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
          vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
          reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
          vec3 h = normalize( directLight.direction + geometryViewDir );
          float s = pow( saturate( dot( geometryNormal, h ) ), mix( 12.0, 180.0, gSurf.y * gSurf.y ) );
          s = smoothstep( 0.42, 0.52, s ) * gSurf.x * step( 0.0, dot( geometryNormal, directLight.direction ) );
          reflectedLight.directSpecular += directLight.color * s * mix( vec3( 1.0 ), material.diffuseColor, 0.35 ) * RECIPROCAL_PI;
        }
        void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
          reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
        }
        #define RE_Direct RE_Direct_Toon
        #define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`).replace("#include <lights_toon_fragment>", `gSurf = ${useVertexSurface ? "vSurf" : "uSurf"};
#include <lights_toon_fragment>`).replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", `
        vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + totalEmissiveRadiance;
        {
          // Two rim lights that live behind the subject in VIEW space: the team light
          // on one shoulder, the environment on the other. In LIGHTS OUT the team light
          // wraps both edges and is nearly all that is left.
          vec3 V = normalize( vViewPosition );
          float fres = 1.0 - saturate( dot( normal, V ) );
          float edge = smoothstep( 0.52, 0.66, fres );
          float sideA = smoothstep( -0.05, 0.35, dot( normal, normalize( vec3( -0.72, 0.52, -0.25 ) ) ) );
          float sideB = smoothstep( -0.05, 0.35, dot( normal, normalize( vec3( 0.80, 0.42, -0.25 ) ) ) );
          float lo = uLightsOut, facing = 1.0 - fres;
          ${frostGLSL}
          vec3 rim = uTeamRim * uTeamRimStrength * edge * ( sideA + lo * sideB ) * ( 1.0 + lo * 2.2 );
          rim += uEnvRim * uEnvRimStrength * edge * sideB * ( 1.0 - lo );
          // A faint team-coloured fill keeps faces readable in the dark.
          rim += uTeamRim * uTeamRimStrength * lo * 0.05 * ( 0.4 + 0.6 * saturate( normal.y ) ) * diffuseColor.rgb;
          outgoingLight += rim * uRimMul * mix( vec3( 1.0 ), diffuseColor.rgb * 1.6, 0.35 );
          outgoingLight = mix( outgoingLight, uFlashColor * 2.2, uFlash );
        }`);
  };
  material.customProgramCacheKey = () => `toon:${useVertexSurface ? 1 : 0}`;
  return material;
}
function createOutlineMaterial(options2 = {}) {
  const meshBasicMaterial = new MeshBasicMaterial({
    color: options2.color ?? "#0b0a12",
    side: BackSide,
    fog: true
  });
  const options3 = {
    uThick: {
      value: options2.thickness ?? .011
    },
    uPxRange: {
      value: new Vector2(options2.minPx ?? 1.1, options2.maxPx ?? 4.5)
    }
  };
  meshBasicMaterial.userData.outline = options3;
  meshBasicMaterial.onBeforeCompile = material => {
    Object.assign(material.uniforms, options3, {
      uResolution: sharedSceneUniforms.uResolution,
      uPx: sharedSceneUniforms.uPx
    });
    material.vertexShader = material.vertexShader.replace("#include <common>", `#include <common>
        uniform float uThick, uPx; uniform vec2 uResolution, uPxRange;
        ${options2.smooth ? "attribute vec3 aSmooth;" : ""} ${options2.ink ? "attribute float aInk;" : ""}`).replace("#include <begin_vertex>", `
        vec3 olN = ${options2.smooth ? "aSmooth" : "normal"};
        #ifdef USE_SKINNING
          mat4 olSkin = skinWeight.x * getBoneMatrix( skinIndex.x ) + skinWeight.y * getBoneMatrix( skinIndex.y )
                      + skinWeight.z * getBoneMatrix( skinIndex.z ) + skinWeight.w * getBoneMatrix( skinIndex.w );
          olN = ( bindMatrixInverse * olSkin * bindMatrix * vec4( olN, 0.0 ) ).xyz;
        #endif
        #ifdef USE_INSTANCING
          olN = mat3( instanceMatrix ) * olN;
        #endif
        #include <begin_vertex>`).replace("#include <project_vertex>", `#include <project_vertex>
        {
          vec3 nv = normalize( normalMatrix * olN );
          float pxPerM = projectionMatrix[1][1] * uResolution.y * 0.5 / max( gl_Position.w, 0.05 );
          float px = clamp( uThick * pxPerM, uPxRange.x * uPx, uPxRange.y * uPx ) ${options2.ink ? "* aInk" : ""};
          vec2 dir = nv.xy / max( length( nv.xy ), 1e-4 );
          gl_Position.xy += dir * px / ( uResolution * 0.5 ) * gl_Position.w;
        }`);
  };
  meshBasicMaterial.customProgramCacheKey = () => `outline:${options2.smooth ? 1 : 0}${options2.ink ? 1 : 0}`;
  return meshBasicMaterial;
}

export { createOutlineMaterial, createToonMaterial, frostGLSL, sharedToonUniforms }
