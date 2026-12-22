// Preview studio, menu stage, roster layout and portraits. See issues 080.

import { defaultCourtLook, neutralGrade } from '../render/graphics.js'
import { DataTexture, Mesh, MirroredRepeatWrapping, OrthographicCamera, PlaneGeometry, SRGBColorSpace, Scene, ShaderMaterial, TextureLoader, Vector2 } from 'three'
import { courtPreviewPath } from './images.js'
import { damp } from '../match/math.js'

const previewLook = {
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
    this.gfx.setLook(previewLook);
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

export { CourtPreviewBackdrop }
