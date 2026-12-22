// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { createOutlineMaterial, createToonMaterial, sharedToonUniforms } from '../render/toon.js'
import { ballRadius } from '../catalog/rules.js'
import { Color, Group, Mesh, Quaternion, SphereGeometry, Vector3 } from 'three'
import { effectMaterial, effectQuad } from './effect-pool.js'
import { floorOverlays } from './floor-overlays.js'
import { clamp, damp, saturate, smoothstep } from '../match/math.js'
import { sharedSceneUniforms } from '../render/graphics.js'
import ballGLSL from '../shaders/ballGLSL.glsl?raw'
import haloFragment from '../shaders/haloFragment.glsl?raw'
import streakFragment from '../shaders/streakFragment.glsl?raw'

function ballMaterial(uHot, uHotColor) {
  const value = sharedToonUniforms();
  value.uTeamRim.value.set("#ffd2a0");
  value.uTeamRimStrength.value = .55;
  const toonMaterial = createToonMaterial({
    rim: 1.1,
    spec: .35,
    gloss: .45,
    halftone: .8
  }, value);
  const callback = toonMaterial.onBeforeCompile.bind(toonMaterial);
  toonMaterial.onBeforeCompile = (material, second) => {
    callback(material, second);
    material.uniforms.uHot = uHot;
    material.uniforms.uHotColor = uHotColor;
    material.vertexShader = material.vertexShader.replace("#include <common>", `#include <common>
varying vec3 vBall;`).replace("#include <begin_vertex>", `#include <begin_vertex>
vBall = position / ${ballRadius.toFixed(4)};`);
    material.fragmentShader = material.fragmentShader.replace("#include <common>", `#include <common>
${ballGLSL}`).replace("#include <color_fragment>", `#include <color_fragment>
        float bGroove; vec3 bP = normalize( vBall );
        diffuseColor.rgb = rlBall( bP, bGroove ) * mix( 1.0, 0.45, uHot );`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        // Never lost against a dark court; and in LIGHTS OUT the channels are the lamp.
        totalEmissiveRadiance += diffuseColor.rgb * 0.10 * ( 1.0 - uHot );
        vec3 bHot = mix( uHotColor, uHotColor.r > uHotColor.b ? vec3( 1.0, 0.86, 0.62 ) : vec3( 0.80, 0.95, 1.0 ), 0.65 );
        float bPulse = 0.85 + 0.15 * sin( uTime * 17.0 + bP.y * 5.0 );
        totalEmissiveRadiance += uHot * bPulse * ( bHot * bGroove * 4.2 + uHotColor * 0.16 );`);
  };
  toonMaterial.customProgramCacheKey = () => "toon:ball";
  return toonMaterial;
}
const haloVertex = `
  uniform vec3 uAt; uniform float uSize; out vec2 vP;
  void main() {
    vP = position.xy * uSize;
    vec3 w = vec3( uAt.x + vP.x, 0.012, uAt.z - vP.y );
    vec4 clip = projectionMatrix * viewMatrix * vec4( w, 1.0 );
    vec4 cn = projectionMatrix * viewMatrix * vec4( w + normalize( cameraPosition - w ) * 0.03, 1.0 );
    clip.z = cn.z / cn.w * clip.w; gl_Position = clip;
  }`;
const streakVertex = `
  uniform vec3 uAt, uFlow; uniform float uLen; out vec2 vP; out float vLen;
  void main() {
    vec4 c = viewMatrix * vec4( uAt, 1.0 );
    vec3 f = mat3( viewMatrix ) * uFlow; vec2 d = length( f.xy ) > 1e-3 ? normalize( f.xy ) : vec2( 0.0, 1.0 );
    float len = mix( 1.0, uLen, min( 1.0, length( f.xy ) ) );
    vLen = len;
    // Local frame: +y runs down the tail.
    vP = vec2( position.x * 2.7, mix( -2.7, 2.4 + len * 2.6, position.y * 0.5 + 0.5 ) );
    c.xy += ( vec2( d.y, -d.x ) * vP.x + d * vP.y ) * ${ballRadius.toFixed(4)};
    c.z -= 0.16;
    gl_Position = projectionMatrix * c;
  }`;
function createBasketball() {
  const root = new Group();
  root.name = "ball";
  const uHotK = {
    value: 0
  };
  const uColor = {
    value: new Color("#ff8a1f")
  };
  const value = ballMaterial(uHotK, uColor);
  const outlineMaterial = createOutlineMaterial({
    thickness: .011,
    minPx: 1.4,
    maxPx: 5
  });
  const sphereGeometry = new SphereGeometry(ballRadius, 48, 32);
  const group = new Group();
  const group2 = new Group();
  const mesh = new Mesh(sphereGeometry, value);
  mesh.castShadow = true;
  const mesh2 = new Mesh(sphereGeometry, outlineMaterial);
  group2.add(mesh, mesh2);
  group.add(group2);
  root.add(group);
  const value2 = effectQuad();
  const uAt = {
    value: new Vector3(0, 1, 0)
  };
  const material = effectMaterial(haloVertex, haloFragment, {
    uAt,
    uSize: {
      value: 1
    },
    uColor,
    uAir: {
      value: 0
    },
    uHeld: {
      value: 0
    },
    uHotK
  });
  const mesh3 = new Mesh(value2, material);
  mesh3.frustumCulled = false;
  mesh3.renderOrder = 8;
  floorOverlays.add(mesh3);
  const material2 = effectMaterial(streakVertex, streakFragment, {
    uAt,
    uFlow: {
      value: new Vector3(0, 1, 0)
    },
    uLen: {
      value: 1
    },
    uHeat: {
      value: 0
    },
    uColor
  });
  const mesh4 = new Mesh(value2, material2);
  mesh4.frustumCulled = false;
  mesh4.renderOrder = 24;
  mesh4.visible = false;
  root.add(mesh3, mesh4);
  const vector3 = new Vector3(0, 0, 1);
  const vector32 = new Vector3(0, 1, 0);
  const vector33 = new Vector3(0, 0, 1);
  const vector34 = new Vector3(0, 1, 0);
  const quaternion = new Quaternion();
  let result = 0;
  let result2 = 0;
  let result3 = 0;
  let result4 = 0;
  let result5 = 0;
  let result6 = 0;
  return {
    root,
    update(first, second) {
      const point = second.vel;
      const value3 = point.length();
      uAt.value.copy(second.pos);
      group.position.copy(second.pos);
      if (second.pos.y < ballRadius * 2.2 && result4 < -1.5 && point.y > result4 + 2) {
        result3 = Math.max(result3, clamp(-result4 * 1.9, 3, 11));
      }
      result4 = point.y;
      result3 += (-result2 * 900 - result3 * 34) * Math.min(first, 1 / 40);
      result2 += result3 * Math.min(first, 1 / 40);
      result = damp(result, second.held ? 0 : smoothstep(6, 17, value3) * .34, 22, first);
      const value4 = clamp(result2, -.12, .3);
      if (Math.abs(value4) > .02) {
        vector33.copy(vector32);
        callback(1 - value4);
      } else {
        if (value3 > .5) {
          vector33.copy(point).multiplyScalar(1 / value3);
        }
        callback(1 + result);
      }
      group.quaternion.setFromUnitVectors(vector3, vector33);
      group2.quaternion.copy(quaternion.copy(group.quaternion).invert()).multiply(second.quat);
      if (second.color) {
        uColor.value.copy(second.color);
      }
      const value5 = second.color ? second.lights : 0;
      uHotK.value = value5;
      result6 = damp(result6, second.held ? 0 : 1, 10, first);
      material.uniforms.uAir.value = result6;
      material.uniforms.uHeld.value = second.held ? 1 : 0;
      material.uniforms.uSize.value = .5 + saturate(second.pos.y / 5) * .75 + value5 * .7;
      result5 = damp(result5, value5, 7, first);
      mesh4.visible = result5 > .01;
      if (mesh4.visible) {
        const value6 = saturate(value3 / 9);
        vector34.lerp(ballDirection.set(-point.x, -point.y, -point.z).multiplyScalar(value3 > .1 ? value6 / value3 : 0).addScaledVector(vector32, .85 - value6 * .6), 1 - Math.exp(-first * 14));
        material2.uniforms.uFlow.value.copy(vector34).normalize();
        material2.uniforms.uLen.value = .55 + value6 * 1.5;
        material2.uniforms.uHeat.value = result5 * (second.held ? .75 : 1) * (1 + sharedSceneUniforms.uHype.value * .2);
      }
    },
    dispose() {
      floorOverlays.delete(mesh3);
      sphereGeometry.dispose();
      value2.dispose();
      value.dispose();
      outlineMaterial.dispose();
      material.dispose();
      material2.dispose();
    }
  };
  function callback(value3) {
    const ratio = 1 / Math.sqrt(Math.max(value3, .3));
    group.scale.set(ratio, ratio, value3);
  }
}
const ballDirection = new Vector3();

export { createBasketball }
