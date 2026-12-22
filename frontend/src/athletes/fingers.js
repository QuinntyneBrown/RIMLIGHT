// Finger rest pose, bone weights, nail geometry and hand textures. See issues 074.

import { athleteBoneIndex, firstFingerBone } from './skeleton.js'
import { distributeByDensity, findSurfaceDistanceAlongRay, mixBodyValue, sampleSurfaceRadii, smoothBodyFalloff, smoothBodyStep, smoothFieldMinimum, unitBodyValue } from './fields.js'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { handSizeFactor } from './flex.js'
import { blendSkinSurface, paintTaperedStroke, shadeFinger, tintPalm } from './skin.js'
import { colorBrightness, fillAtlasPatch, shadeColor } from './atlas.js'
import { blurReliefStroke } from './seams.js'

const palmBlendFactor = .0042;
const fingerBoneChain = fingerIndex => [athleteBoneIndex.handL, firstFingerBone + fingerIndex * 3, firstFingerBone + fingerIndex * 3 + 1, ...(fingerIndex < 4 ? [firstFingerBone + fingerIndex * 3 + 2] : [])];
// Pass the remaining hand weight down the finger chain at successive local Y thresholds, shifting each transition with surface orientation.
function writeFingerSkinWeights(finger, fingerIndex, localY, dorsalBlend, height, boneWeightPairs) {
  const chain = fingerBoneChain(fingerIndex);
  const lastBoneIndex = chain.length - 1;
  let remainingWeight = 1;
  for (let index = 0; index < lastBoneIndex; index++) {
    const value = (index ? .0048 : .0064) * height;
    const value2 = finger.at[index][1] - (index ? .003 : .006) * height * (dorsalBlend * 2 - 1) - (index ? 0 : .002 * height);
    const value3 = smoothBodyStep(value2 + value, value2 - value, localY);
    boneWeightPairs[index * 2] = chain[index];
    boneWeightPairs[index * 2 + 1] = remainingWeight * (1 - value3);
    remainingWeight *= value3;
  }
  boneWeightPairs[lastBoneIndex * 2] = chain[lastBoneIndex];
  boneWeightPairs[lastBoneIndex * 2 + 1] = remainingWeight;
}
function writePalmWeights(body, x, y, z, out) {
  const hand = body.hand;
  const height = body.h;
  let result = 0;
  for (; result < 2 && z < hand[result + 1].o[2];) {
    result++;
  }
  const value = unitBodyValue((hand[result].o[2] - z) / (hand[result].o[2] - hand[result + 1].o[2]));
  const value2 = mixBodyValue(hand[result].o[1], hand[result + 1].o[1], value) - .006 * height * (2 * smoothBodyStep(-.005 * height, .007 * height, x) - 1) - .002 * height;
  const value3 = smoothBodyStep(value2 + .0064 * height, value2 - .0064 * height, y);
  const value4 = smoothBodyStep(.32, .68, value);
  out.fill(0);
  out[0] = athleteBoneIndex.handL;
  out[1] = 1 - value3;
  out[2] = firstFingerBone + result * 3;
  out[3] = value3 * (1 - value4);
  out[4] = firstFingerBone + (result + 1) * 3;
  out[5] = value3 * value4;
}
function fingerAttachmentPaths(body) {
  const weights = new Float64Array(8);
  return body.hand.map((item, index) => ({
    path: item.path,
    ra: item.r * 1.17,
    rb: item.r * 1.05,
    bones: value => {
      weights.fill(0);
      writeFingerSkinWeights(item, index, (value - item.o[1]) / item.m[4], .5, body.h, weights);
      const value2 = weights[7] > .001 ? 2 : 0;
      return [weights[value2], weights[value2 + 1], weights[value2 + 2], weights[value2 + 3], weights[value2 + 4], weights[value2 + 5]];
    }
  }));
}
function createHandPose(body) {
  const value = body.h;
  const value2 = body.hand[4];
  const value3 = -(body.d.upperArm + body.d.foreArm + body.d.palm);
  const apply = value23 => new Vector3(...value23);
  const value4 = apply(value2.o);
  const value5 = handSizeFactor * value;
  const value6 = apply([-.0236 * value5, value3 + .0072 * value5, .0246 * value5]);
  const value7 = apply([-.0352 * value5, value3 + .0012 * value5, .0035 * value5]);
  const value8 = value6.clone().sub(value4).normalize();
  const value9 = value7.clone().sub(value6).normalize();
  const value10 = value8.clone().cross(value9).normalize();
  const apply2 = value23 => {
    const value24 = value23.clone().negate();
    const value25 = value10.clone().negate();
    const value26 = value24.clone().cross(value25);
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(value26, value24, value25));
  };
  const [value11, value12, value13, value14, value15, value16, value17, value18, value19] = value2.m;
  const value20 = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(apply([value11, value12, value13]), apply([value14, value15, value16]), apply([value17, value18, value19]))).invert();
  const value21 = apply2(value8).multiply(value20);
  const value22 = apply2(value9).multiply(value20);
  return {
    joints: body.hand.map(item => item.at.slice(0, -1).map(item2 => item.to(item2))),
    shut: [value21, value21.clone().invert().multiply(value22)]
  };
}
const fingerFullTurn = Math.PI * 2;
const fingerTextureLayout = height => ({
  w: .066,
  h: .083 * height,
  up: .011 * height
});
// Skin the five digits locally, add textured nails at details 2 and 3, then move them to arm space and blend the roots into the palm.
function* buildSkinnedFingers(mesh, body, detail, fingerRects, palmLightening) {
  const height = body.h;
  const handRange = mesh.begin();
  const radialSegments = [4, 6, 8, 10][detail];
  const shaftSegments = [4, 6, 8, 14][detail];
  const tipSegments = [1, 1, 2, 3][detail];
  const palmBlendDistance = palmBlendFactor * height;
  const savedPen = {
    ...mesh.pen
  };
  const rootWeights = [];
  const boneWeightPairs = new Float64Array(8);
  const textureLayout = fingerTextureLayout(height);
  const fingerToArm = new Matrix4();
  for (const [item, item2] of body.hand.entries()) {
    const {
      at,
      m: item22,
      own
    } = item2;
    const value = at.length - 1;
    const value2 = -at[value][1];
    const value3 = item < 4 ? -.004 * height : -.012 * height;
    const apply = value7 => {
      let result = 0;
      for (; result < value - 1 && value7 > -at[result + 1][1];) {
        result++;
      }
      return mixBodyValue(at[result][0], at[result + 1][0], unitBodyValue((value7 + at[result][1]) / (at[result][1] - at[result + 1][1]))) - .08 * item2.r;
    };
    const value4 = distributeByDensity(shaftSegments, value2, value3, value7 => {
      let result = 1;
      for (let index = 1; index < value; index++) {
        result += 1.5 * smoothBodyFalloff(value7, -at[index][1], .007 * height);
      }
      return result;
    });
    const apply2 = (x, y, z) => {
      const value7 = Math.PI + y / radialSegments * fingerFullTurn;
      const value8 = x < tipSegments ? (1 - x / tipSegments) * Math.PI * .5 : 0;
      const value9 = x < tipSegments ? value2 : value4[x - tipSegments];
      const cosine = Math.cos(value8);
      z[0] = apply(value9);
      z[1] = -value9;
      z[2] = 0;
      z[3] = Math.sin(value7) * cosine;
      z[4] = -Math.sin(value8);
      z[5] = Math.cos(value7) * cosine;
    };
    const float64Array = new Float64Array(6);
    const value5 = sampleSurfaceRadii(own, shaftSegments + tipSegments, radialSegments, apply2, item2.r, .02 * height);
    const value6 = mesh.grid(shaftSegments + tipSegments, radialSegments, (x, y, z) => {
      apply2(x, y, float64Array);
      const value7 = value5[x * (radialSegments + 1) + y];
      for (let index = 0; index < 3; index++) {
        z[index] = float64Array[index] + float64Array[3 + index] * value7;
      }
    });
    mesh.fieldNormals(value6, own, 9e-4);
    if (fingerRects) {
      mesh.map(value6, fingerRects.skin, (item3, index, item4, item5, item6) => {
        item6[0] = (item + (item3 - value6.v0) % (radialSegments + 1) / radialSegments) * textureLayout.w;
        item6[1] = textureLayout.h - textureLayout.up - Math.min(-item4, textureLayout.h - textureLayout.up - .001);
      });
    }
    const items = [];
    const apply3 = (x, y, z) => {
      writeFingerSkinWeights(item2, item, y, z, height, boneWeightPairs);
      for (let index = 0; index < 4; index++) {
        mesh.si[x * 4 + index] = index <= value ? boneWeightPairs[index * 2] : 0;
        mesh.sw[x * 4 + index] = index <= value ? boneWeightPairs[index * 2 + 1] : 0;
      }
    };
    mesh.each(value6, (x, y, z) => {
      const value7 = smoothBodyStep(-.35, .45, mesh.nrm[x * 3]);
      apply3(x, z, value7);
      rootWeights.push(smoothBodyStep(-at[1][1] * .7, -at[1][1] * .1, -z));
      const value8 = smoothBodyStep(-at[value - 1][1], value2, -z);
      items.push(1 - value7, value8);
      mesh.srf[x * 3] *= Math.max(value7, value8) * smoothBodyStep(.002 * height, .008 * height, -z);
      mesh.srf[x * 3 + 2] += .09 * smoothBodyStep(-.3, -.75, mesh.nrm[x * 3]);
    });
    if (detail > 1 && fingerRects) {
      appendFingernail(mesh, item2, apply, detail, fingerRects.nail, value7 => {
        apply3(value7, -value2, 1);
        tintPalm(mesh, value7, 0, 1, palmLightening);
        rootWeights.push(0);
      });
    }
    const options2 = {
      ...value6,
      v1: mesh.nv,
      i1: mesh.ni
    };
    mesh.move(options2, fingerToArm.set(item22[0], item22[3], item22[6], item2.o[0], item22[1], item22[4], item22[7], item2.o[1], item22[2], item22[5], item22[8], item2.o[2], 0, 0, 0, 1));
    blendSkinSurface(mesh, value6, body.palm, palmBlendDistance, undefined, .09);
    mesh.fieldNormals(value6, (x, y, z) => smoothFieldMinimum(item2.arm(x, y, z), body.palm(x, y, z), palmBlendDistance), .0018, value7 => body.palm(mesh.pos[value7 * 3], mesh.pos[value7 * 3 + 1], mesh.pos[value7 * 3 + 2]) < palmBlendDistance);
    mesh.each(value6, (x, y, z, w) => {
      mesh.ink[x] *= .62;
      const value7 = (x - value6.v0) * 2;
      const value8 = smoothBodyStep(2.6 * palmBlendDistance, .5 * palmBlendDistance, body.palm(y, z, w));
      tintPalm(mesh, x, mixBodyValue(items[value7], smoothBodyStep(.35, -.3, mesh.nrm[x * 3]), value8), items[value7 + 1], palmLightening);
      let result = 1;
      for (const item3 of [item - 1, item + 1]) {
        if (item3 >= 0 && item3 < 4 && item < 4) {
          result = Math.min(result, body.hand[item3].arm(y, z, w));
        }
      }
      shadeFinger(mesh, x, smoothBodyStep(.0042 * height, 4e-4 * height, result));
    });
    yield;
  }
  mesh.pen = savedPen;
  return {
    r: mesh.end(handRange),
    roots: Float32Array.from(rootWeights)
  };
}
// Project a nail grid onto the fingertip field using the thumb or finger dimensions, map the nail texture and apply tip weights before restoring the pen.
function appendFingernail(mesh, finger, centerXAtDistance, detail, nailRect, bindNailVertex) {
  const tipIndex = finger.at.length - 1;
  const radius = finger.r;
  const nailTipDistance = -finger.at[tipIndex][1] + (finger.thumb ? .86 : .76) * radius;
  const nailLength = (finger.thumb ? 1.55 : 1.32) * radius;
  const halfArcRadians = finger.thumb ? 1 : .92;
  const lengthSegments = detail > 2 ? 5 : 3;
  const arcSegments = detail > 2 ? 6 : 4;
  const savedPen = mesh.pen;
  mesh.pen = {
    ...savedPen,
    ink: 0,
    spec: .34,
    gloss: .62,
    skin: .45
  };
  const nailRange = mesh.grid(lengthSegments, arcSegments, (x, y, z) => {
    const ratio = x / lengthSegments;
    const value = (y / arcSegments * 2 - 1) * halfArcRadians * (1 - .1 * ratio);
    const value2 = nailTipDistance - nailLength * ratio;
    const value3 = centerXAtDistance(Math.min(value2, -finger.at[tipIndex][1]));
    const cosine = Math.cos(value);
    const sine = Math.sin(value);
    const value4 = findSurfaceDistanceAlongRay(finger.own, value3, -value2, 0, cosine, 0, sine, radius * .8, radius * 3) + radius * (.055 * smoothBodyStep(1, .75, ratio) * smoothBodyStep(halfArcRadians, halfArcRadians * .8, Math.abs(value)) + .05 * (1 - ratio));
    z[0] = value3 + cosine * value4;
    z[1] = -value2;
    z[2] = sine * value4;
  });
  mesh.fieldNormals(nailRange, finger.own, .0012);
  mesh.map(nailRange, nailRect, (item, index, item2, item3, item4) => {
    const value = item - nailRange.v0;
    item4[0] = value % (arcSegments + 1) / arcSegments * nailRect.w;
    item4[1] = Math.floor(value / (arcSegments + 1)) / lengthSegments * nailRect.h;
  });
  mesh.each(nailRange, bindNailVertex);
  mesh.pen = savedPen;
}
function allocateHandTextures(atlas, body, {
  skin,
  nails
}, detail) {
  if (!detail) {
    return null;
  }
  const height = body.h;
  const layout = fingerTextureLayout(height);
  const value = shadeColor(skin, .5, "#4a1420");
  const value2 = shadeColor(skin, .72, "#7a2a2c");
  const value3 = .5 + .5 * Math.max(body.old, body.bony);
  const skin2 = atlas.rect(layout.w * 5, layout.h, detail > 1 ? 720 : 300, (x, y, z) => {
    fillAtlasPatch(x, y, skin);
    body.hand.forEach((item, index) => {
      const apply = value7 => (index + value7) * layout.w;
      const apply2 = value7 => layout.up + value7;
      const value5 = item.at.length - 1;
      const apply3 = (value7, value8, value9, value10, value11, fillStyle, value12) => {
        const value13 = Array.from({
          length: 9
        }, (first, second) => {
          const value14 = second / 4 - 1;
          return [apply(value7 + value14 * value9), apply2(value8 + value10 * (1 - value14 * value14))];
        });
        x.fillStyle = fillStyle;
        paintTaperedStroke(x, value13, value11);
        blurReliefStroke(z, y, drawing => {
          value13.forEach(([item4, item5], index3) => index3 ? drawing.lineTo(item4, item5) : drawing.moveTo(item4, item5));
        }, value11 * 2.2, -value12);
      };
      for (let index2 = 1; index2 < value5; index2++) {
        const value6 = -item.at[index2][1];
        apply3(.25, value6 - 5e-4 * height, .2, 6e-4 * height, .0017, value, .8);
        if (index2 === 1) {
          apply3(.25, value6 + .0022 * height, .17, 6e-4 * height, .0012, value2, .5);
        }
        for (const [item2, item3] of [[-.0026, 1], [0, 1.1], [.0026, .9]]) {
          if (item2 === 0 || value3 > .6 || index2 === 1) {
            apply3(.75, value6 + item2 * height, .1 * item3, (item2 < 0 ? -1 : 1) * 8e-4 * height, .0011 * value3 * 1.3, value2, .45);
          }
        }
      }
      if (index < 4) {
        apply3(.25, .0145 * height, .2, 8e-4 * height, .0015, value, .7);
      }
    });
  });
  const value4 = nails ?? shadeColor(shadeColor(skin, .8, "#ff9d90"), colorBrightness(skin) > .5 ? 1.16 : 1.34);
  const nail = atlas.rect(.016, .018, detail > 1 ? 1700 : 300, (drawing, y, drawing2) => {
    const {
      w: value5,
      h: value6
    } = y;
    const apply = value7 => {
      drawing.beginPath();
      drawing.moveTo(value7, value6 + .001);
      drawing.lineTo(value7, value6 * .34);
      drawing.bezierCurveTo(value7, value7 - value6 * .07, value5 - value7, value7 - value6 * .07, value5 - value7, value6 * .34);
      drawing.lineTo(value5 - value7, value6 + .001);
      drawing.closePath();
    };
    fillAtlasPatch(drawing, y, skin);
    drawing.fillStyle = shadeColor(skin, .42, "#3a0f1c");
    apply(3e-4);
    drawing.fill();
    drawing.save();
    apply(.0011);
    drawing.clip();
    drawing.fillStyle = value4;
    drawing.fillRect(0, 0, value5, value6);
    if (!nails) {
      drawing.fillStyle = shadeColor(value4, 1.3);
      drawing.beginPath();
      drawing.ellipse(value5 / 2, value6 * .17, value5 * .27, value6 * .13, 0, 0, 7);
      drawing.fill();
      drawing.fillStyle = shadeColor(value4, 1.55);
      drawing.beginPath();
      drawing.moveTo(0, value6);
      drawing.lineTo(0, value6 * .84);
      drawing.quadraticCurveTo(value5 / 2, value6 * .94, value5, value6 * .84);
      drawing.lineTo(value5, value6);
      drawing.fill();
    }
    drawing.fillStyle = shadeColor(value4, .82);
    drawing.fillRect(value5 * .8, 0, value5 * .2, value6);
    drawing.fillStyle = shadeColor(value4, 1.75);
    drawing.beginPath();
    drawing.roundRect(value5 * .24, value6 * .3, value5 * .13, value6 * .42, value5 * .06);
    drawing.fill();
    drawing.restore();
    drawing2.fillStyle = "#8c8c8c";
    drawing2.fillRect(0, 0, value5, value6);
  });
  return {
    skin: skin2,
    nail
  };
}

export { allocateHandTextures, buildSkinnedFingers, createHandPose, fingerAttachmentPaths, palmBlendFactor, writePalmWeights }
