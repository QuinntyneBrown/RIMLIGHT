// Expression deltas and placement of head geometry in the bind pose. See issues 074.

import { mixBodyValue, smoothBodyStep } from './fields.js'
import { athleteBoneIndex } from './skeleton.js'
import { skullCenter } from './head.js'

const facialExpressionNames = ["jaw", "smileL", "smileR", "frown", "wide", "pucker", "lipUp", "lipDown", "browInL", "browInR", "browOutL", "browOutR", "squint", "sneerL", "sneerR", "puff"];
// Write 16 XYZ displacement triples in expression order for a head-space point, using signed height from the lip seam to separate upper and lower lip motion.
function sampleFacialExpressionDeltas(head, pointX, pointY, pointZ, deltas, lipOffsetY = pointY - head.mouth.y - head.lips(pointX)) {
  deltas.fill(0);
  const frontWeight = smoothBodyStep(1.5, 5, pointZ);
  if (pointZ < -1.8) {
    return;
  }
  const {
    D: params
  } = head;
  const absX = Math.abs(pointX);
  const side = pointX < 0 ? -1 : 1;
  const mouthY = params.my;
  const mouthHalfWidth = params.mw;
  const relativeX = absX / mouthHalfWidth;
  const lipArc = relativeX < 1 ? Math.sqrt(1 - relativeX * relativeX) : 0;
  const radialFalloff = (x, y, z) => {
    const ratio = ((absX - x) ** 2 + (pointY - y) ** 2) / (z * z);
    if (ratio < 1) {
      return (1 - ratio) ** 2;
    }
    return 0;
  };
  const leftWeight = smoothBodyStep(-.5, .5, pointX);
  const addDelta = (value27, value28, value29, value30, value31 = 1) => {
    deltas[value27 * 3] += value28 * value31;
    deltas[value27 * 3 + 1] += value29 * value31;
    deltas[value27 * 3 + 2] += value30 * value31;
  };
  {
    const value = smoothBodyStep(mouthY + 3.2, mouthY - 2.6, pointY);
    const value2 = (lipOffsetY < 0 ? mixBodyValue(value, 1, lipArc) : mixBodyValue(value, 0, lipArc)) * smoothBodyStep(-1.8, 2.6, pointZ);
    const value3 = .1 * value2;
    const value4 = pointY - 7.6;
    const value5 = pointZ + .6;
    const value6 = Math.cos(value3) - 1;
    const sine = Math.sin(value3);
    addDelta(0, -side * .16 * radialFalloff(4.4, mouthY, 2.6) * frontWeight, value4 * value6 - value5 * sine, value5 * value6 + value4 * sine);
  }
  if (frontWeight !== 0) {
    {
      const value7 = radialFalloff(mouthHalfWidth + .1, mouthY, 2.7) * frontWeight;
      const value8 = radialFalloff(mouthHalfWidth + .3, mouthY + .1, 2.25) * frontWeight;
      const value9 = radialFalloff(4.3, params.cheekY - 1.7, 2.6) * frontWeight;
      const value10 = side * (value7 * .52 + value9 * .2);
      const value11 = value8 * .68 + value9 * .42;
      const value12 = -value7 * .32 + value9 * .42;
      addDelta(1, value10, value11, value12, leftWeight);
      addDelta(2, value10, value11, value12, 1 - leftWeight);
    }
    {
      const value13 = radialFalloff(mouthHalfWidth, mouthY, 2.4) * frontWeight;
      addDelta(3, side * value13 * .12, -value13 * .6, 0);
      addDelta(3, 0, .28 * radialFalloff(0, mouthY - 2.2, 2) * frontWeight, .22 * radialFalloff(0, mouthY - 2.4, 1.8) * frontWeight);
    }
    {
      const value14 = radialFalloff(mouthHalfWidth, mouthY, 2.8) * frontWeight;
      addDelta(4, side * value14 * .55, 0, -value14 * .26);
    }
    {
      const value15 = smoothBodyStep(mouthHalfWidth + 2.6, mouthHalfWidth * .9, Math.hypot(pointX, (pointY - mouthY) * 1.2)) * frontWeight;
      addDelta(5, -side * value15 * Math.min(absX, mouthHalfWidth) * .33, 0, radialFalloff(0, mouthY, 2.6) * .42 * frontWeight);
    }
    if (lipOffsetY > 0) {
      const value16 = Math.pow(lipArc, .8) * smoothBodyStep(2.3, 0, lipOffsetY) * frontWeight;
      addDelta(6, 0, .42 * value16, .06 * value16);
    } else {
      const value17 = Math.pow(lipArc, .8) * smoothBodyStep(-2.1, 0, lipOffsetY) * frontWeight;
      addDelta(7, 0, -.5 * value17, .05 * value17);
    }
    {
      const value18 = smoothBodyStep(params.ey + .55, params.ey + 1.45, pointY) * smoothBodyStep(17.6, params.ey + 3.05, pointY) * frontWeight;
      const value19 = smoothBodyStep(params.bX - .6, params.bx + .4, absX) * value18;
      const value20 = (value18 - value19) * smoothBodyStep(8, 6.2, absX);
      if (value18 > 0) {
        addDelta(8, side * .3 * value19, value19, -.12 * value19, leftWeight);
        addDelta(9, side * .3 * value19, value19, -.12 * value19, 1 - leftWeight);
        addDelta(10, 0, value20, 0, leftWeight);
        addDelta(11, 0, value20, 0, 1 - leftWeight);
      }
    }
    {
      const value21 = radialFalloff(3.6, params.ey - 1.65, 2.1) * frontWeight;
      addDelta(12, 0, value21 * .4, value21 * .2);
    }
    {
      const value22 = radialFalloff(params.nx, params.nw, 1.8) * frontWeight;
      const value23 = radialFalloff(1.6, mouthY + 1.2, 1.7) * frontWeight * (lipOffsetY > 0 ? 1 : 0);
      const value24 = side * value22 * .14;
      const value25 = value22 * .4 + value23 * .22;
      addDelta(13, value24, value25, -value22 * .06, leftWeight);
      addDelta(14, value24, value25, -value22 * .06, 1 - leftWeight);
    }
    {
      const value26 = radialFalloff(4.2, 5.6, 2.8) * frontWeight;
      addDelta(15, side * value26 * .45, 0, value26 * .45);
    }
  }
}
function fitMeshToHead(mesh, head, part) {
  const positions2 = mesh.pos;
  for (let index = part.v0 * 3; index < part.v1 * 3; index += 3) {
    positions2[index] *= head.sc;
    positions2[index + 1] = positions2[index + 1] * head.sc + head.oy;
    positions2[index + 2] *= head.sc;
  }
  for (let index2 = part.v0; index2 < part.v1; index2++) {
    if (mesh.sw[index2 * 4] === 1 && mesh.si[index2 * 4] === 0) {
      mesh.si[index2 * 4] = athleteBoneIndex.head;
    }
  }
}
const skullAzimuth = (x, z) => Math.atan2(x - skullCenter[0], z - skullCenter[2]);

export { facialExpressionNames, fitMeshToHead, sampleFacialExpressionDeltas, skullAzimuth }
