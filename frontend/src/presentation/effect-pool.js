// Ball, marks, action indicators, particles and effect controller. See issues 090.

import { AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending, DynamicDrawUsage, FrontSide, GLSL3, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, ZeroFactor } from 'three'
import { sharedSceneUniforms } from '../render/graphics.js'
import effectUniformsGLSL from '../shaders/effectUniformsGLSL.glsl?raw'

const effectClock = {
  uT: {
    value: 0
  }
};
const inkColor = new Color("#0b0a12");
const paperColor = new Color("#f4efe6");
const effectCoverageGLSL = `
  /** Antialiased coverage of a signed distance, negative inside. Crisp at every resolution. */
  float cover( float d ) { float w = max( fwidth( d ), 1e-5 ); return clamp( 0.5 - d / w, 0.0, 1.0 ); }
  /** Halftone screen shared with the characters: coverage of dots that merge as tone goes to 1. */
  float dots( float tone, float cell ) {
    vec2 p = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * gl_FragCoord.xy / ( cell * uPx );
    float d = length( fract( p ) - 0.5 ) * 1.4142;
    float w = 1.4142 / ( cell * uPx );
    return smoothstep( w, -w, d - tone * 1.08 ) * step( 0.004, tone );
  }
  /** Ink is for daylight; in LIGHTS OUT the darkness does its work. */
  float inkK() { return 1.0 - uLightsOut * 0.9; }
  float litK() { return 1.0 + uLightsOut * 0.35; }
`;
// Share time and light uniforms for depth-tested, premultiplied effects that preserve depth and destination alpha.
function effectMaterial(vertexShader, fragmentShader, uniforms = {}, side = FrontSide) {
  return new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms: {
      uT: effectClock.uT,
      uPx: sharedSceneUniforms.uPx,
      uLightsOut: sharedSceneUniforms.uLightsOut,
      uLightsColor: sharedSceneUniforms.uLightsColor,
      uResolution: sharedSceneUniforms.uResolution,
      ...uniforms
    },
    vertexShader: `${effectUniformsGLSL}
${vertexShader}`,
    fragmentShader: `${effectUniformsGLSL}
out vec4 outColor;
${effectCoverageGLSL}
${fragmentShader}`,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    toneMapped: false,
    fog: false
  });
}
// Cycle through interleaved slots, marking each write dirty and keeping the batch alive until the latest expiry.
class EffectPool {
  constructor(capacity, stride, attributes, geometry) {
    this.capacity = capacity;
    this.stride = stride;
    this.data = new Float32Array(capacity * stride);
    this.buffer = new InstancedInterleavedBuffer(this.data, stride, 1);
    this.buffer.setUsage(DynamicDrawUsage);
    this.geometry.index = geometry.index;
    this.geometry.setAttribute("position", geometry.getAttribute("position"));
    attributes.forEach((item26, index17) => this.geometry.setAttribute(item26, new InterleavedBufferAttribute(this.buffer, 4, index17 * 4)));
    this.geometry.instanceCount = capacity;
    for (let index16 = 0; index16 < capacity; index16++) {
      this.data[index16 * stride + 3] = 1e9;
    }
  }
  geometry = new InstancedBufferGeometry();
  data;
  buffer;
  head = 0;
  until = -1;
  next(until) {
    this.until = Math.max(this.until, until);
    const offset = this.head * this.stride;
    this.head = (this.head + 1) % this.capacity;
    this.buffer.addUpdateRange(offset, this.stride);
    this.buffer.needsUpdate = true;
    return offset;
  }
  get alive() {
    return effectClock.uT.value < this.until;
  }
  clear() {
    this.until = -1;
    for (let index16 = 0; index16 < this.capacity; index16++) {
      this.data[index16 * this.stride + 3] = 1e9;
    }
    this.buffer.clearUpdateRanges();
    this.buffer.needsUpdate = true;
  }
  dispose() {
    this.geometry.dispose();
  }
}
const effectQuad = () => {
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  bufferGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  return bufferGeometry;
};
const subdividedStrip = segments => {
  const float32Array = new Float32Array((segments + 1) * 6);
  const items = [];
  for (let index = 0; index <= segments; index++) {
    if (float32Array.set([index / segments, -1, 0, index / segments, 1, 0], index * 6), index < segments) {
      const value = index * 2;
      items.push(value, value + 1, value + 2, value + 1, value + 3, value + 2);
    }
  }
  const bufferGeometry = new BufferGeometry();
  bufferGeometry.setAttribute("position", new BufferAttribute(float32Array, 3));
  bufferGeometry.setIndex(items);
  return bufferGeometry;
};
const randomBetween = (minimum = 0, maximum = 1) => minimum + Math.random() * (maximum - minimum);

export { EffectPool, effectClock, effectMaterial, effectQuad, inkColor, paperColor, randomBetween, subdividedStrip }
