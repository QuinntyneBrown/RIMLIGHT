// Preview studio, menu stage, roster layout and portraits. See issues 080.

import { AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, Mesh, PlaneGeometry, PointLight, Points, RingGeometry, Scene, ShaderMaterial, TorusGeometry } from 'three'
import { teamLights } from '../catalog/rules.js'
import { CourtLighting, sharedSceneUniforms } from '../render/graphics.js'
import { createNeonMaterial, createStageMaterial, setStageGlow, stageNoiseGLSL } from './studio-materials.js'
import { damp } from '../match/math.js'

const studioLook = {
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
const ringHeight = 1.62;
const ringRadius = 1.62;
// Light the preview floor with team lamps and a ring that blends toward the selected color, replacing the stepped flicker with a gradual rise when reduced flashing is enabled.
class PortraitStudio {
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
  constructor(shadows) {
    const scene = this.scene;
    this.lights = new CourtLighting(scene, Math.min(shadows, 2048));
    const shadowCamera = this.lights.key.shadow.camera;
    shadowCamera.left = -6;
    shadowCamera.right = 6;
    shadowCamera.top = 5;
    shadowCamera.bottom = -3;
    this.lights.setLook(studioLook);
    const floor = new Mesh(new CircleGeometry(22, 96), createStageMaterial({
      color: "#2b2937",
      roughness: .62,
      paint: .55,
      paintScale: 1.1
    }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const lineMaterial = createStageMaterial({
      color: "#b9b2a6",
      roughness: .9,
      paint: .9,
      paintScale: .35
    });
    lineMaterial.polygonOffset = true;
    lineMaterial.polygonOffsetFactor = -2;
    const addFloorMarking = (x, y = 0, z = 0) => {
      const mesh3 = new Mesh(x, lineMaterial);
      mesh3.rotation.x = -Math.PI / 2;
      mesh3.position.set(y, .004, z);
      mesh3.receiveShadow = true;
      scene.add(mesh3);
    };
    addFloorMarking(new RingGeometry(1.7, 1.76, 128));
    addFloorMarking(new RingGeometry(6.2, 6.27, 160, 1, Math.PI * .05, Math.PI * .9), 0, 3.4);
    addFloorMarking(new PlaneGeometry(24, .06), 0, -1.9);
    this.ringMat = createNeonMaterial({
      color: "#ffffff",
      intensity: 4.2,
      fog: false
    });
    const ringMesh = new Mesh(new TorusGeometry(ringRadius, .021, 12, 160), this.ringMat);
    ringMesh.position.set(0, ringHeight, -1.55);
    scene.add(ringMesh);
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
          value: ringRadius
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
    const haloMesh = new Mesh(new PlaneGeometry(7.4, 7.4), this.haloMat);
    haloMesh.position.set(0, ringHeight, -1.58);
    scene.add(haloMesh);
    this.ringLight.position.set(0, .45, -1.75);
    scene.add(this.ringLight);
    for (const item26 of [-1, 1]) {
      const color = item26 < 0 ? teamLights.hot : teamLights.cold;
      const tube = createNeonMaterial({
        color,
        intensity: 3.4,
        fog: false
      });
      const mesh = new Mesh(new CapsuleGeometry(.035, 4.6, 6, 12), tube);
      mesh.position.set(item26 * 5, 2.5, -2.7);
      scene.add(mesh);
      const mesh2 = new Mesh(new BoxGeometry(.16, 5.4, .1), createStageMaterial({
        color: "#16151d",
        roughness: .5,
        metalness: .6
      }));
      mesh2.position.set(item26 * 5, 2.6, -2.82);
      scene.add(mesh2);
      const light = new PointLight(color, studioIntensity, 15, 1.7);
      light.position.set(item26 * 4.7, 2.7, -2);
      scene.add(light);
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
        ${stageNoiseGLSL}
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
    const wallMesh = new Mesh(new CylinderGeometry(14, 14, 16, 96, 1, true), this.wall);
    wallMesh.position.y = 6;
    wallMesh.renderOrder = -10;
    scene.add(wallMesh);
    const moteCount = 220;
    const motePositions = new Float32Array(moteCount * 3);
    const moteSeeds = new Float32Array(moteCount);
    let seed = 7;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let index16 = 0; index16 < moteCount; index16++) {
      motePositions[index16 * 3] = (random() - .5) * 11;
      motePositions[index16 * 3 + 1] = random() * 4;
      motePositions[index16 * 3 + 2] = -2.2 + random() * 5;
      moteSeeds[index16] = random();
    }
    const moteGeometry = new BufferGeometry();
    moteGeometry.setAttribute("position", new BufferAttribute(motePositions, 3));
    moteGeometry.setAttribute("aSeed", new BufferAttribute(moteSeeds, 1));
    this.motes = new Points(moteGeometry, new ShaderMaterial({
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
    scene.add(this.motes);
  }
  setLights(hotColor, coldColor) {
    this.lamps.forEach((item27, index16) => {
      item27.tube.color.set(index16 ? coldColor : hotColor);
      item27.light.color.set(index16 ? coldColor : hotColor);
    });
    for (const item26 of [this.wall, this.motes.material]) {
      item26.uniforms.uHot.value.set(hotColor);
      item26.uniforms.uCold.value.set(coldColor);
    }
  }
  setRing(color, restartFlicker) {
    this.ringGoal.set(color);
    if (restartFlicker) {
      this.flick = 0;
    }
  }
  update(deltaSeconds, reduceFlashing) {
    this.ring.lerp(this.ringGoal, 1 - Math.exp(-14 * deltaSeconds));
    this.ringColor.copy(this.ring).multiplyScalar(1.8);
    this.flick = Math.min(1, this.flick + deltaSeconds * 3.4);
    const flickerProgress = this.flick;
    const targetPower = reduceFlashing ? .6 + .4 * flickerProgress : flickerProgress < .12 ? .9 : flickerProgress < .24 ? .15 : flickerProgress < .4 ? .75 : flickerProgress < .5 ? .3 : 1;
    this.power = damp(this.power, targetPower, 34, deltaSeconds);
    const pulse = 1 + Math.sin(sharedSceneUniforms.uTime.value * 23) * .008 + Math.sin(sharedSceneUniforms.uTime.value * 1.7) * .02;
    const ringIntensity = this.power * pulse;
    this.ringMat.color.copy(this.ring).lerp(whiteLight, .35);
    setStageGlow(this.ringMat, 4.2 * ringIntensity);
    this.haloMat.uniforms.uPower.value = ringIntensity;
    this.wall.uniforms.uPower.value = ringIntensity;
    this.ringLight.color.copy(this.ring);
    this.ringLight.intensity = 12 * ringIntensity;
    this.lamps.forEach((item26, index16) => {
      const value4 = 1 + Math.sin(sharedSceneUniforms.uTime.value * (1.1 + index16 * .4) + index16 * 2) * .03;
      item26.light.intensity = studioIntensity * value4;
      setStageGlow(item26.tube, 3.4 * value4);
    });
  }
}
const whiteLight = new Color("#ffffff");
const studioIntensity = 16;

export { PortraitStudio, studioLook }
