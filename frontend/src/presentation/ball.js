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

// Run the toon hook first, then add procedural ball shading and heat-driven pulses along the seams.
function ballMaterial(uHot, uHotColor) {
  const sharedUniforms = sharedToonUniforms();
  sharedUniforms.uTeamRim.value.set("#ffd2a0");
  sharedUniforms.uTeamRimStrength.value = .55;
  const material = createToonMaterial({
    rim: 1.1,
    spec: .35,
    gloss: .45,
    halftone: .8
  }, sharedUniforms);
  const compileToon = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (material2, second) => {
    compileToon(material2, second);
    material2.uniforms.uHot = uHot;
    material2.uniforms.uHotColor = uHotColor;
    material2.vertexShader = material2.vertexShader.replace("#include <common>", `#include <common>
varying vec3 vBall;`).replace("#include <begin_vertex>", `#include <begin_vertex>
vBall = position / ${ballRadius.toFixed(4)};`);
    material2.fragmentShader = material2.fragmentShader.replace("#include <common>", `#include <common>
${ballGLSL}`).replace("#include <color_fragment>", `#include <color_fragment>
        float bGroove; vec3 bP = normalize( vBall );
        diffuseColor.rgb = rlBall( bP, bGroove ) * mix( 1.0, 0.45, uHot );`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        // Never lost against a dark court; and in LIGHTS OUT the channels are the lamp.
        totalEmissiveRadiance += diffuseColor.rgb * 0.10 * ( 1.0 - uHot );
        vec3 bHot = mix( uHotColor, uHotColor.r > uHotColor.b ? vec3( 1.0, 0.86, 0.62 ) : vec3( 0.80, 0.95, 1.0 ), 0.65 );
        float bPulse = 0.85 + 0.15 * sin( uTime * 17.0 + bP.y * 5.0 );
        totalEmissiveRadiance += uHot * bPulse * ( bHot * bGroove * 4.2 + uHotColor * 0.16 );`);
  };
  material.customProgramCacheKey = () => "toon:ball";
  return material;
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
// Preserve spin and volume through squash and stretch while centering the floor cue and flame at orders 8 and 24.
function createBasketball() {
  const root = new Group();
  root.name = "ball";
  const heatUniform = {
    value: 0
  };
  const glowColorUniform = {
    value: new Color("#ff8a1f")
  };
  const ballMaterial2 = ballMaterial(heatUniform, glowColorUniform);
  const outlineMaterial = createOutlineMaterial({
    thickness: .011,
    minPx: 1.4,
    maxPx: 5
  });
  const sphereGeometry = new SphereGeometry(ballRadius, 48, 32);
  const stretchGroup = new Group();
  const spinGroup = new Group();
  const ballMesh = new Mesh(sphereGeometry, ballMaterial2);
  ballMesh.castShadow = true;
  const outlineMesh = new Mesh(sphereGeometry, outlineMaterial);
  spinGroup.add(ballMesh, outlineMesh);
  stretchGroup.add(spinGroup);
  root.add(stretchGroup);
  const quadGeometry = effectQuad();
  const centerUniform = {
    value: new Vector3(0, 1, 0)
  };
  const floorMaterial = effectMaterial(haloVertex, haloFragment, {
    uAt: centerUniform,
    uSize: {
      value: 1
    },
    uColor: glowColorUniform,
    uAir: {
      value: 0
    },
    uHeld: {
      value: 0
    },
    uHotK: heatUniform
  });
  const floorCue = new Mesh(quadGeometry, floorMaterial);
  floorCue.frustumCulled = false;
  floorCue.renderOrder = 8;
  floorOverlays.add(floorCue);
  const flameMaterial = effectMaterial(streakVertex, streakFragment, {
    uAt: centerUniform,
    uFlow: {
      value: new Vector3(0, 1, 0)
    },
    uLen: {
      value: 1
    },
    uHeat: {
      value: 0
    },
    uColor: glowColorUniform
  });
  const flameMesh = new Mesh(quadGeometry, flameMaterial);
  flameMesh.frustumCulled = false;
  flameMesh.renderOrder = 24;
  flameMesh.visible = false;
  root.add(floorCue, flameMesh);
  const localZ = new Vector3(0, 0, 1);
  const worldUp = new Vector3(0, 1, 0);
  const stretchAxis = new Vector3(0, 0, 1);
  const flameFlow = new Vector3(0, 1, 0);
  const inverseStretchRotation = new Quaternion();
  let speedStretch = 0;
  let squash = 0;
  let squashVelocity = 0;
  let previousVerticalSpeed = 0;
  let flameIntensity = 0;
  let airBlend = 0;
  return {
    root,
    update(deltaSeconds, ballPose) {
      const velocity = ballPose.vel;
      const speed = velocity.length();
      centerUniform.value.copy(ballPose.pos);
      stretchGroup.position.copy(ballPose.pos);
      if (ballPose.pos.y < ballRadius * 2.2 && previousVerticalSpeed < -1.5 && velocity.y > previousVerticalSpeed + 2) {
        squashVelocity = Math.max(squashVelocity, clamp(-previousVerticalSpeed * 1.9, 3, 11));
      }
      previousVerticalSpeed = velocity.y;
      squashVelocity += (-squash * 900 - squashVelocity * 34) * Math.min(deltaSeconds, 1 / 40);
      squash += squashVelocity * Math.min(deltaSeconds, 1 / 40);
      speedStretch = damp(speedStretch, ballPose.held ? 0 : smoothstep(6, 17, speed) * .34, 22, deltaSeconds);
      const clampedSquash = clamp(squash, -.12, .3);
      if (Math.abs(clampedSquash) > .02) {
        stretchAxis.copy(worldUp);
        setAxialScale(1 - clampedSquash);
      } else {
        if (speed > .5) {
          stretchAxis.copy(velocity).multiplyScalar(1 / speed);
        }
        setAxialScale(1 + speedStretch);
      }
      stretchGroup.quaternion.setFromUnitVectors(localZ, stretchAxis);
      spinGroup.quaternion.copy(inverseStretchRotation.copy(stretchGroup.quaternion).invert()).multiply(ballPose.quat);
      if (ballPose.color) {
        glowColorUniform.value.copy(ballPose.color);
      }
      const targetHeat = ballPose.color ? ballPose.lights : 0;
      heatUniform.value = targetHeat;
      airBlend = damp(airBlend, ballPose.held ? 0 : 1, 10, deltaSeconds);
      floorMaterial.uniforms.uAir.value = airBlend;
      floorMaterial.uniforms.uHeld.value = ballPose.held ? 1 : 0;
      floorMaterial.uniforms.uSize.value = .5 + saturate(ballPose.pos.y / 5) * .75 + targetHeat * .7;
      flameIntensity = damp(flameIntensity, targetHeat, 7, deltaSeconds);
      flameMesh.visible = flameIntensity > .01;
      if (flameMesh.visible) {
        const value = saturate(speed / 9);
        flameFlow.lerp(ballDirection.set(-velocity.x, -velocity.y, -velocity.z).multiplyScalar(speed > .1 ? value / speed : 0).addScaledVector(worldUp, .85 - value * .6), 1 - Math.exp(-deltaSeconds * 14));
        flameMaterial.uniforms.uFlow.value.copy(flameFlow).normalize();
        flameMaterial.uniforms.uLen.value = .55 + value * 1.5;
        flameMaterial.uniforms.uHeat.value = flameIntensity * (ballPose.held ? .75 : 1) * (1 + sharedSceneUniforms.uHype.value * .2);
      }
    },
    dispose() {
      floorOverlays.delete(floorCue);
      sphereGeometry.dispose();
      quadGeometry.dispose();
      ballMaterial2.dispose();
      outlineMaterial.dispose();
      floorMaterial.dispose();
      flameMaterial.dispose();
    }
  };
  function setAxialScale(value) {
    const ratio = 1 / Math.sqrt(Math.max(value, .3));
    stretchGroup.scale.set(ratio, ratio, value);
  }
}
const ballDirection = new Vector3();

export { createBasketball }
