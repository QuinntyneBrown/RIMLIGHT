// Pack sleeve depth bias and resolve overlap in clip space. See issues 076.

import { smoothBodyStep } from './fields.js'
import { athleteBoneIndex, bonesPerHand, firstFingerBone, helperBoneIndex } from './skeleton.js'
import { Vector3 } from 'three'

const maxArmDepthOffset = .12;
const limbDepthOffset = depth => .06 * smoothBodyStep(-.018, .042, depth) + .05 * smoothBodyStep(.03, .11, depth);
function applySleeveDepthBias(mesh, part, bindMatrix, sleeveLength) {
  const inverseBind = bindMatrix.clone().invert().elements;
  mesh.each(part, (x, y, z, w) => {
    mesh.lie[x] = Math.max(mesh.lie[x], .4 * limbDepthOffset(sleeveLength - .01 + inverseBind[1] * Math.abs(y) + inverseBind[5] * z + inverseBind[9] * w + inverseBind[13]));
  });
}
const armDepthChannel = new Uint8Array(128);
const armDepthWeight = new Float32Array(128);
for (const [item22, item23, item24] of [["L", 1, firstFingerBone], ["R", -1, firstFingerBone + bonesPerHand]]) {
  const apply2 = (x, y, z = 1) => {
    armDepthChannel[x] = y;
    armDepthWeight[x] = z * item23;
  };
  apply2(athleteBoneIndex[`arm${item22}`], 1, .7);
  apply2(helperBoneIndex[`elb${item22}`], 1);
  apply2(athleteBoneIndex[`fore${item22}`], 1);
  apply2(helperBoneIndex[`twi${item22}`], 2);
  for (const item25 of [athleteBoneIndex[`hand${item22}`], athleteBoneIndex[`fing${item22}`], athleteBoneIndex[`thumb${item22}`], helperBoneIndex[`fi2${item22}`]]) {
    apply2(item25, 3);
  }
  for (let index15 = 0; index15 < bonesPerHand; index15++) {
    apply2(item24 + index15, 3);
  }
}
// Pack aLie as four normalized signed bytes holding the depth offset divided by 0.12 m followed by arm, twist and hand influences, positive on the left and negative on the right.
function packArmDepthAttribute(depthOffset, skinIndices, skinWeights, vertexIndex, packedDepth, boneRemap) {
  const offset = vertexIndex * 4;
  packedArmDepthScratch.fill(0);
  for (let index = offset; index < offset + 4; index++) {
    const value = boneRemap[skinIndices[index]];
    packedArmDepthScratch[armDepthChannel[value]] += armDepthWeight[value] * skinWeights[index];
  }
  packedArmDepthScratch[0] = depthOffset / maxArmDepthOffset;
  for (let index2 = 0; index2 < 4; index2++) {
    packedDepth[offset + index2] = Math.round(Math.max(-1, Math.min(1, packedArmDepthScratch[index2])) * 127);
  }
}
const packedArmDepthScratch = new Float64Array(4);
const vectorsPerArm = 6;
const armDepthDeclarations = `
  attribute vec4 aLie;
  uniform vec4 uArms[ ${vectorsPerArm * 2} ];
  /** How much nearer a place of an arm has to come to lie on the cloth it went through, along the line of sight; loose cloth hangs a hand's width off the body. What is behind the middle of the body stays there. */
  float rlBefore( const in int k, const in int at ) {
    vec3 p = uArms[ k + at ].xyz, d = p - uArms[ k ].xyz, eye = normalize( cameraPosition - p ), x = uArms[ k + 1 ].xyz, z = uArms[ k + 2 ].xyz;
    vec2 q = vec2( dot( d, x ), dot( d, z ) ), e = vec2( dot( eye, x ), dot( eye, z ) );
    float a = max( dot( e, e ), 1e-3 ), b = dot( q, e ), c = dot( q, q ) - 1.0, way = c < 0.0 ? min( 0.2, ( sqrt( b * b - a * c ) - b ) / a ) : 0.0;
    return ( way + 0.06 * ( 1.0 - smoothstep( 0.0, 1.3, c ) ) ) * smoothstep( -0.45, -0.05, b / sqrt( a ) );
  }`;
const armDepthProjection = (outline = false) => `
  if ( gl_Position.w > 0.2 ) {
    float lie = ${maxArmDepthOffset.toFixed(3)} * aLie.x, side = aLie.y + aLie.z + aLie.w;
    int arm = side < 0.0 ? ${vectorsPerArm} : 0;
    if ( side != 0.0 && uArms[ arm ].w > 0.0 ) {
      vec2 part = vec2( abs( aLie.y ), abs( aLie.z + aLie.w ) );
      float come = 0.0;
      if ( part.x > 0.0 ) come += part.x * rlBefore( arm, 3 );
      if ( part.y > 0.0 ) come += part.y * max( rlBefore( arm, 4 ), rlBefore( arm, 5 ) );
      lie -= ${outline ? "max( 0.0, come - 0.03 )" : "come"} * ( 1.0 - smoothstep( 0.04, 0.2, aLie.x ) );
    }
    vec4 q = projectionMatrix * vec4( mvPosition.xy, mvPosition.z - lie, 1.0 );
    gl_Position.z = q.z / q.w * gl_Position.w;
  }`;
class BodyFlexUniforms {
  constructor(bones, springs) {
    this.bones = bones;
    this.springs = springs;
  }
  u = {
    uArms: {
      value: new Float32Array(vectorsPerArm * 8)
    }
  };
  p = new Vector3();
  update() {
    const {
      bones,
      springs,
      p: point
    } = this;
    const value4 = this.u.uArms.value;
    for (let index16 = 0; index16 < 2; index16++) {
      const value5 = index16 * vectorsPerArm * 4;
      const value6 = firstFingerBone + index16 * bonesPerHand;
      const elements = bones[value6 + 5].matrixWorld.elements;
      const elements2 = bones[athleteBoneIndex.spine].matrixWorld.elements;
      point.setFromMatrixPosition(bones[index16 ? athleteBoneIndex.foreR : athleteBoneIndex.foreL].matrixWorld).toArray(value4, value5 + 12);
      point.setFromMatrixPosition(bones[index16 ? helperBoneIndex.twiR : helperBoneIndex.twiL].matrixWorld).toArray(value4, value5 + 16);
      point.setFromMatrixPosition(bones[value6 + 3].matrixWorld);
      point.set((point.x + elements[12]) / 2, (point.y + elements[13]) / 2, (point.z + elements[14]) / 2).toArray(value4, value5 + 20);
      let result2 = .12;
      value4[value5 + 3] = 0;
      for (let index17 = value5 + 12; index17 < value5 + 24; index17 += 4) {
        if ((value4[index17] - elements2[12]) ** 2 + (value4[index17 + 1] - elements2[13]) ** 2 + (value4[index17 + 2] - elements2[14]) ** 2 > 1) {
          continue;
        }
        const value7 = springs.gap(value4[index17], value4[index17 + 1], value4[index17 + 2], value4, value5, result2);
        if (value7 < result2) {
          result2 = value7;
          value4[value5 + 3] = 1;
        }
      }
    }
  }
}

export { BodyFlexUniforms, applySleeveDepthBias, armDepthDeclarations, armDepthProjection, limbDepthOffset, packArmDepthAttribute }
