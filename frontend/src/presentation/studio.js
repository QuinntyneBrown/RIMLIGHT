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
    const group = this.scene;
    this.lights = new CourtLighting(group, Math.min(shadows, 2048));
    const camera = this.lights.key.shadow.camera;
    camera.left = -6;
    camera.right = 6;
    camera.top = 5;
    camera.bottom = -3;
    this.lights.setLook(studioLook);
    const mesh = new Mesh(new CircleGeometry(22, 96), createStageMaterial({
      color: "#2b2937",
      roughness: .62,
      paint: .55,
      paintScale: 1.1
    }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    group.add(mesh);
    const stageMaterial = createStageMaterial({
      color: "#b9b2a6",
      roughness: .9,
      paint: .9,
      paintScale: .35
    });
    stageMaterial.polygonOffset = true;
    stageMaterial.polygonOffsetFactor = -2;
    const apply3 = (x, y = 0, z = 0) => {
      const mesh7 = new Mesh(x, stageMaterial);
      mesh7.rotation.x = -Math.PI / 2;
      mesh7.position.set(y, .004, z);
      mesh7.receiveShadow = true;
      group.add(mesh7);
    };
    apply3(new RingGeometry(1.7, 1.76, 128));
    apply3(new RingGeometry(6.2, 6.27, 160, 1, Math.PI * .05, Math.PI * .9), 0, 3.4);
    apply3(new PlaneGeometry(24, .06), 0, -1.9);
    this.ringMat = createNeonMaterial({
      color: "#ffffff",
      intensity: 4.2,
      fog: false
    });
    const mesh2 = new Mesh(new TorusGeometry(ringRadius, .021, 12, 160), this.ringMat);
    mesh2.position.set(0, ringHeight, -1.55);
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
    const mesh3 = new Mesh(new PlaneGeometry(7.4, 7.4), this.haloMat);
    mesh3.position.set(0, ringHeight, -1.58);
    group.add(mesh3);
    this.ringLight.position.set(0, .45, -1.75);
    group.add(this.ringLight);
    for (const item28 of [-1, 1]) {
      const color = item28 < 0 ? teamLights.hot : teamLights.cold;
      const tube = createNeonMaterial({
        color,
        intensity: 3.4,
        fog: false
      });
      const mesh4 = new Mesh(new CapsuleGeometry(.035, 4.6, 6, 12), tube);
      mesh4.position.set(item28 * 5, 2.5, -2.7);
      group.add(mesh4);
      const mesh5 = new Mesh(new BoxGeometry(.16, 5.4, .1), createStageMaterial({
        color: "#16151d",
        roughness: .5,
        metalness: .6
      }));
      mesh5.position.set(item28 * 5, 2.6, -2.82);
      group.add(mesh5);
      const light = new PointLight(color, studioIntensity, 15, 1.7);
      light.position.set(item28 * 4.7, 2.7, -2);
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
    const mesh6 = new Mesh(new CylinderGeometry(14, 14, 16, 96, 1, true), this.wall);
    mesh6.position.y = 6;
    mesh6.renderOrder = -10;
    group.add(mesh6);
    const value4 = 220;
    const float32Array = new Float32Array(value4 * 3);
    const float32Array2 = new Float32Array(value4);
    let result2 = 7;
    const apply4 = () => (result2 = result2 * 16807 % 2147483647) / 2147483647;
    for (let index16 = 0; index16 < value4; index16++) {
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
    this.lamps.forEach((item29, index16) => {
      item29.tube.color.set(index16 ? second : first);
      item29.light.color.set(index16 ? second : first);
    });
    for (const item28 of [this.wall, this.motes.material]) {
      item28.uniforms.uHot.value.set(first);
      item28.uniforms.uCold.value.set(second);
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
    this.ringMat.color.copy(this.ring).lerp(whiteLight, .35);
    setStageGlow(this.ringMat, 4.2 * value6);
    this.haloMat.uniforms.uPower.value = value6;
    this.wall.uniforms.uPower.value = value6;
    this.ringLight.color.copy(this.ring);
    this.ringLight.intensity = 12 * value6;
    this.lamps.forEach((item28, index16) => {
      const value7 = 1 + Math.sin(sharedSceneUniforms.uTime.value * (1.1 + index16 * .4) + index16 * 2) * .03;
      item28.light.intensity = studioIntensity * value7;
      setStageGlow(item28.tube, 3.4 * value7);
    });
  }
}
const whiteLight = new Color("#ffffff");
const studioIntensity = 16;

export { PortraitStudio, studioLook }
