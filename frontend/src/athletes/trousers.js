// Leg wraps, fold displacements and lower garment geometry. See issues 075.

import { clampBodyValue, distributeByDensity, mixBodyValue, sampleSurfaceRadii, smoothBodyFalloff, smoothBodyStep, smoothFieldMinimum, unitBodyValue } from './fields.js'
import { legPanelAngles, sleeveRipple } from './clothing.js'
import { athleteBoneIndex } from './skeleton.js'
import { shadeColor } from './atlas.js'
import { reliefColor } from './seams.js'
import { limbDepthOffset } from './arm-depth.js'
import { alignGridDiagonals, smoothGridNormals } from './folds.js'
import { hipFlex, kneeFlex } from './flex.js'

const bottomHalfTurn = Math.PI;
const bottomFullTurn = bottomHalfTurn * 2;
const legWrapAngle = .03 * bottomFullTurn;
function buildLegWrap(outfit, cut) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const columns = outfit.n(12, 8);
  const rows = outfit.n(cut.rows ?? 6, 3);
  outfit.wraps.push({
    limb: "leg",
    side: cut.side,
    from: cut.from,
    to: cut.to
  });
  const value = distributeByDensity(rows, cut.to, cut.from, value9 => 1 + 1.1 * smoothBodyFalloff(value9, body.d.thigh, .05 * height));
  const apply = (x, y, z) => {
    const value9 = -Math.PI / 2 + y / columns * bottomFullTurn;
    z[0] = 0;
    z[1] = -value[x];
    z[2] = -.004 * height * smoothBodyFalloff(value[x], body.d.thigh + body.d.shin * .28, body.d.shin * .5);
    z[3] = Math.sin(value9);
    z[4] = 0;
    z[5] = Math.cos(value9);
  };
  const values = sampleSurfaceRadii(body.leg, rows, columns, apply, .03 * height, .09 * height);
  const float64Array = new Float64Array(6);
  const value2 = legWrapAngle * height;
  const value3 = cut.to - cut.from + .004;
  const value4 = outfit.rnd.range(0, 6);
  const value5 = (cut.folds ?? 0) * .0035 * height;
  const float32Array = new Float32Array(values.length);
  const value6 = cut.paint ? outfit.atlas.rect(value2, value3, cut.dens ?? 500, cut.paint) : null;
  const value7 = mesh.grid(rows, columns, (x, y, z) => {
    apply(x, y, float64Array);
    const value9 = x * (columns + 1) + y;
    const value10 = y / columns * bottomFullTurn;
    const value11 = value5 ? sleeveRipple(value[x] * 90 / height + Math.sin(value10 + value4) * 1.4 + value4) : 0;
    const value12 = cut.wrinkles ? cut.wrinkles.drape.at(y / columns * value2, value[x] - cut.from + .002) : 0;
    const value13 = values[value9] + cut.ease(value[x], value10 - Math.PI / 2) - value5 * value11 - (cut.wrinkles?.deep ?? 0) * value12;
    float32Array[value9] = value11;
    z[0] = float64Array[0] + float64Array[3] * value13;
    z[1] = float64Array[1];
    z[2] = float64Array[2] + float64Array[5] * value13;
  });
  mesh.gridNormals(value7, rows, columns, true);
  if (value6) {
    mesh.map(value7, value6, (item, index, item2, item3, item4) => {
      item4[0] = (item - value7.v0) % (columns + 1) / columns * value2;
      item4[1] = clampBodyValue(cut.to + item2 + .002, 0, value3);
    });
  }
  const float32Array2 = new Float32Array(8);
  mesh.each(value7, (x, y, z) => {
    outfit.w.leg(-z, 1, float32Array2);
    for (let index = 0; index < 4; index++) {
      mesh.si[x * 4 + index] = float32Array2[index * 2];
      mesh.sw[x * 4 + index] = float32Array2[index * 2 + 1];
    }
  });
  if (value5) {
    mesh.tint(value7, (x, y, z, w) => 1 - .25 * float32Array[w - value7.v0]);
  }
  const value8 = (cut.thick ?? .003) * (height / 1.9);
  if (cut.end !== false) {
    mesh.rim(mesh.rowEdges(value7, columns, 0, false), value8, .012, .7);
  }
  if (cut.top !== false) {
    mesh.rim(mesh.rowEdges(value7, columns, rows, true), value8, .012, .75);
  }
  value7.v1 = mesh.nv;
  value7.i1 = mesh.ni;
  mesh.move(value7, outfit.skel.bind[athleteBoneIndex.thighL]);
  if (cut.side === -1) {
    outfit.flip(value7);
  } else {
    if (cut.side === undefined) {
      outfit.twin(value7);
    }
  }
}
const legFoldStride = 10;
class LegFoldField {
  constructor(values2, value4, value5, top, crisp) {
    this.W = value4;
    this.top = top;
    this.crisp = crisp;
    this.K = new Float64Array(values2.length * legFoldStride);
    values2.forEach((item26, index16) => {
      const apply3 = value7 => (value7 + Math.PI / 2) / bottomFullTurn * value4;
      let result2 = apply3(item26.from[0]);
      let result3 = item26.from[1] * value5 + top;
      let result4 = apply3(item26.to[0]);
      let result5 = item26.to[1] * value5 + top;
      let result6 = (item26.bow ?? 0) * value5;
      const value6 = item26.kind !== "open" && result4 < result2;
      if (value6) {
        [result2, result3, result4, result5] = [result4, result5, result2, result3];
        result6 = -result6;
      }
      const distance = Math.hypot(result4 - result2, result5 - result3);
      this.K.set([(result2 + result4) / 2, (result3 + result5) / 2, (result4 - result2) / distance, (result5 - result3) / distance, distance, result6, item26.w * value5, item26.d, item26.kind === "open" ? 1 : item26.kind === "even" ? 0 : value6 ? 3 : 2, item26.kind === "open" && result6 < 0 ? -1 : 1], index16 * legFoldStride);
    });
  }
  K;
  xy(first, second) {
    return [(first + Math.PI / 2) / bottomFullTurn * this.W, second + this.top];
  }
  at(first, second) {
    const {
      K: values2,
      W: value4
    } = this;
    let result2 = 0;
    for (let index16 = 0; index16 < values2.length; index16 += legFoldStride) {
      const value5 = first - values2[index16] - value4 * Math.round((first - values2[index16]) / value4);
      const value6 = second - values2[index16 + 1];
      const value7 = .5 + (value5 * values2[index16 + 2] + value6 * values2[index16 + 3]) / values2[index16 + 4];
      if (value7 < 0 || value7 > 1.02) {
        continue;
      }
      const value8 = (value5 * values2[index16 + 3] - value6 * values2[index16 + 2] - values2[index16 + 5] * 4 * value7 * (1 - value7)) * values2[index16 + 9];
      const value9 = 1 - (value8 > 0 ? value8 : value8 * -foldBackScale) / values2[index16 + 6];
      if (value9 > 0) {
        result2 += (1 - result2) * values2[index16 + 7] * legFoldEnvelope(value7, values2[index16 + 8]) * Math.pow(value9, this.crisp);
      }
    }
    return result2;
  }
  etch(drawing, second) {
    const {
      K: values2,
      W: value4
    } = this;
    const value5 = 12;
    drawing.save();
    drawing.globalCompositeOperation = "multiply";
    for (let index16 = 0; index16 < values2.length; index16 += legFoldStride) {
      const [value6, value7, value8, value9, value10, value11,, value12, value13] = values2.subarray(index16, index16 + legFoldStride);
      const value14 = Array.from({
        length: value5 + 1
      }, (first, second2) => {
        const ratio = second2 / value5;
        const value18 = value11 * 4 * ratio * (1 - ratio);
        const value19 = (ratio - .5) * value10;
        return [value6 + value8 * value19 + value9 * value18, value7 + value9 * value19 - value8 * value18, .0016 * legFoldEnvelope(Math.min(1, ratio), value13)];
      });
      drawing.fillStyle = `rgb(255,${Math.round(255 - 95 * Math.min(1, value12))},255)`;
      for (const item26 of [-second.w, 0, second.w]) {
        drawing.beginPath();
        for (const [item27, item28, item29] of value14) {
          drawing.lineTo(item27 + item26 + value9 * item29, item28 - value8 * item29);
        }
        for (let index17 = value5; index17 >= 0; index17--) {
          const [value15, value16, value17] = value14[index17];
          drawing.lineTo(value15 + item26 - value9 * value17, value16 + value8 * value17);
        }
        drawing.fill();
      }
    }
    drawing.restore();
  }
  draw(drawing, drawing2, value4, value5, value6 = .4) {
    const {
      K: values2,
      W: value7
    } = this;
    const value8 = 12;
    const value9 = shadeColor(value5, .45);
    const value10 = 9e-4;
    drawing.save();
    drawing2.save();
    drawing.beginPath();
    drawing.rect(-.01, -.01, value4.w + .02, value4.h + .02);
    drawing.clip();
    for (let index16 = 0; index16 < values2.length; index16 += legFoldStride) {
      const [value11, value12, value13, value14, value15, value16, value17, value18, value19, value20] = values2.subarray(index16, index16 + legFoldStride);
      const value21 = Math.abs(value13) * value15 / 2 + value17 + Math.abs(value16);
      const value22 = Array.from({
        length: value8 + 1
      }, (first, second) => {
        const ratio = second / value8;
        const value23 = value16 * 4 * ratio * (1 - ratio);
        const value24 = (ratio - .5) * value15;
        const value25 = legFoldEnvelope(Math.min(1, ratio), value19);
        return [value11 + value13 * value24 + value14 * value23, value12 + value14 * value24 - value13 * value23, value25, value19 === 1 ? value25 * smoothBodyStep(1.04, .72, ratio) : value25];
      });
      const apply3 = (value23, value24, value25, value26, value27) => {
        value23.beginPath();
        for (const [item30, item31, ...item32] of value22) {
          value23.lineTo(item30 + value24 + value14 * value25 * item32[value27 - 2], item31 - value13 * value25 * item32[value27 - 2]);
        }
        for (let index17 = value8; index17 >= 0; index17--) {
          const value28 = value22[index17][value27];
          value23.lineTo(value22[index17][0] + value24 + value14 * value26 * value28, value22[index17][1] - value13 * value26 * value28);
        }
        value23.fill();
      };
      for (const item26 of [-value7, 0, value7]) {
        if (!(value11 + item26 + value21 < 0 || value11 + item26 - value21 > value7)) {
          drawing.globalCompositeOperation = "multiply";
          drawing.fillStyle = `rgba(70,48,104,${value6 * Math.min(1, .35 + .65 * value18)})`;
          apply3(drawing, item26, 0, -value20 * value17 * .7 / foldBackScale, 2);
          drawing.globalCompositeOperation = "screen";
          drawing.fillStyle = `rgba(255,232,190,${.12 * Math.min(1, value18)})`;
          apply3(drawing, item26, -value20 * value17 * .7 / foldBackScale, -value20 * value17 * 1.25 / foldBackScale, 2);
          drawing.globalCompositeOperation = "source-over";
          drawing.fillStyle = value9;
          apply3(drawing, item26, -value10 * (.7 + .6 * value18), value10 * (.7 + .6 * value18), 3);
          for (const [item27, item28, item29] of [[.5 * value18, value17 * .5, value17 * .35], [-.8 * value18, .005, .005], [-1.7 * value18, .0018, .0018]]) {
            drawing2.fillStyle = reliefColor(item27, .7);
            apply3(drawing2, item26, item28, -item29, 2);
          }
        }
      }
    }
    drawing.restore();
    drawing2.restore();
  }
}
const foldBackScale = 2;
const legFoldEnvelope = (fraction, kind) => {
  if (kind === 1) {
    return smoothBodyStep(0, .6, fraction);
  }
  if (kind === 0) {
    return smoothBodyStep(0, .42, fraction) * smoothBodyStep(1, .58, fraction);
  }
  const value = kind === 3 ? 1 - fraction : fraction;
  return smoothBodyStep(0, .16, value) * Math.pow(Math.max(0, 1 - value), .8);
};
// Build the bottoms from waist to hem and mirror the first leg only below detail 2 when opposite shirt tuck samples differ by at most 0.05.
function* buildBottomMesh(outfit, cut) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const dims = body.d;
  const hipY2 = dims.hipsY - dims.hipDrop;
  const hipHalf = dims.hipHalf;
  const legAngle = Math.PI / 30;
  const hipPadding = .035 * height;
  const fullLength = cut.to > dims.thigh * 1.5;
  const trunk = outfit.trunk;
  const waistY = body.y(cut.waist ?? .575);
  const paddedWaistToHip = waistY - (hipY2 - hipPadding);
  const waistToHip = paddedWaistToHip - hipPadding;
  const length = waistToHip + cut.to;
  const tuckAngles = [0, .4, .8, 1.2, 1.6, 2, 2.4, 2.8, bottomHalfTurn];
  const lowestShirtHemY = Math.min(9, ...cut.under.flatMap(value8 => tuckAngles.flatMap(value9 => [value9, -value9]).map(item2 => body.y(.5) + value8.hemAt(item2) * trunk.unit)));
  const cullAboveY = Math.max(lowestShirtHemY + .05 * height, cut.bare);
  const columns = outfit.n(cut.cols ?? 28, 14);
  const rows = outfit.n(cut.rows ?? 18, 8);
  const stride = columns + 1;
  const cuff = cut.cuff ?? 0;
  const distances = distributeByDensity(rows, length, 0, value8 => (waistY - value8 > cullAboveY ? .45 : 1) * (1 + .6 * smoothBodyFalloff(value8, paddedWaistToHip, .05 * height)) + (fullLength ? .8 * smoothBodyFalloff(value8, waistToHip + dims.thigh, .07 * height) + 1.3 * smoothBodyStep(length - .12 * height, length - .05 * height, value8) : .5 * smoothBodyStep(length - .05 * height, length, value8)), cuff ? length - cuff : NaN);
  const crotchY = hipY2 - (cut.crotch ?? .062) * height;
  const cosLeg = Math.cos(legAngle);
  const sinLeg = Math.sin(legAngle);
  const angleAt = value8 => -Math.PI / 2 + value8 % columns / columns * bottomFullTurn;
  const bodyField = (x, y, z) => {
    let result2 = y > hipY2 - .12 * height ? Math.min(body.torso(x, y, z), body.drape(x, y, z)) : 1;
    if (y < hipY2 + .06 * height) {
      result2 = smoothFieldMinimum(result2, body.legB(x, y, z), .03 * height);
    }
    return result2;
  };
  const axisAt = value8 => {
    const maxValue = Math.max(0, value8 - waistToHip);
    const value9 = legAngle * smoothBodyStep(paddedWaistToHip - .035 * height, paddedWaistToHip + .05 * height, value8);
    return [hipHalf + (maxValue > 0 ? sinLeg * maxValue : 0), maxValue > 0 ? hipY2 - cosLeg * maxValue : waistY - value8, value9];
  };
  const writeRay = (x, y, z) => {
    const [value8, value9, value10] = axisAt(x);
    const sine = Math.sin(y);
    z[0] = value8;
    z[1] = value9;
    z[2] = 0;
    z[3] = sine * Math.cos(value10);
    z[4] = sine * Math.sin(value10);
    z[5] = Math.cos(y);
    if (sine < -.05) {
      return (value8 + (value9 > crotchY ? .014 * height : -.0012 * height)) / -sine;
    }
    return .2 * height;
  };
  const ray = new Float64Array(6);
  const bodyRadii = sampleSurfaceRadii(bodyField, rows, columns, (x, y, z) => {
    writeRay(distances[x], angleAt(y), z);
  }, .05 * height, (first, second) => Math.min(.2 * height, writeRay(distances[first], angleAt(second), ray)), 1e-4);
  if (cut.over) {
    for (let index = 0; index < bodyRadii.length; index++) {
      bodyRadii[index] += cut.over(distances[Math.floor(index / stride)] - waistToHip, angleAt(index % stride));
    }
  }
  yield;
  const radii = new Float32Array(bodyRadii.length);
  for (let index2 = 0; index2 <= columns; index2++) {
    const value = angleAt(index2);
    const value2 = cut.slope(value);
    let result = 0;
    for (let index3 = rows; index3 >= 0; index3--) {
      const value3 = index3 * stride + index2;
      const value4 = cuff ? smoothBodyStep(length - cuff - .001 * height, length - cuff + .004 * height, distances[index3]) : 0;
      result = Math.max(bodyRadii[value3] + cut.ease(distances[index3] - waistToHip, value), index3 < rows ? result - value2 * (distances[index3] - distances[index3 + 1]) : 0);
      radii[value3] = result = mixBodyValue(result, bodyRadii[value3] + .0032 * height, value4);
    }
  }
  const massScale = (.052 * body.mass + .02) / .072;
  const width = massScale * .072 * height * bottomFullTurn * .92;
  const atlasHeight = length + .008;
  const foldScale = Math.min(1.2, Math.pow(massScale, 1.3));
  const foldDepth = cut.deep * foldScale;
  const rowExtrema = Array.from({
    length: rows + 1
  }, (first, second) => {
    const items = [0, 0, 0, 0];
    for (let index4 = 0; index4 <= columns; index4++) {
      const value8 = second * stride + index4;
      const minValue = Math.min(radii[value8], writeRay(distances[second], angleAt(index4), ray));
      const value9 = ray[0] + ray[3] * minValue;
      const value10 = ray[5] * minValue;
      if (value10 > items[1]) {
        items[0] = value9;
        items[1] = value10;
      }
      if (value10 < items[3]) {
        items[2] = value9;
        items[3] = value10;
      }
    }
    return items;
  });
  const sampleGrid = (x, y, z) => {
    const value8 = ((z + Math.PI / 2) / bottomFullTurn % 1 + 1) % 1 * columns;
    const minValue = Math.min(columns - 1, Math.floor(value8));
    const value9 = value8 - minValue;
    let result2 = 0;
    for (; result2 < rows - 1 && distances[result2 + 1] > y;) {
      result2++;
    }
    const value10 = unitBodyValue((distances[result2] - y) / (distances[result2] - distances[result2 + 1]));
    const value11 = result2 * stride + minValue;
    return mixBodyValue(mixBodyValue(x[value11], x[value11 + 1], value9), mixBodyValue(x[value11 + stride], x[value11 + stride + 1], value9), value10);
  };
  const makeSurface = (first, second) => (x, y, z) => {
    const value8 = x + waistToHip;
    const value9 = sampleGrid(first, value8, y);
    const [value10, value11, value12] = axisAt(second ? sampleGrid(second, value8, y) : value8);
    const sine = Math.sin(y);
    z[0] = value10 + sine * Math.cos(value12) * value9;
    z[1] = value11 + sine * Math.sin(value12) * value9;
    z[2] = Math.cos(y) * value9;
  };
  const restSurface = makeSurface(radii);
  outfit.legs = {
    at: makeSurface(radii.map((item2, index4) => item2 + .36 * foldDepth * smoothBodyStep(.03 * height, .1 * height, distances[Math.floor(index4 / stride)]))),
    to: cut.to
  };
  const baseWeights = outfit.w.bottom(lowestShirtHemY, hipY2 - crotchY);
  const ankleLimitY = hipY2 - (dims.thigh + dims.shin - .034 * height) * cosLeg;
  const weigh = fullLength ? (x, y, z, w) => baseWeights(x, Math.max(y, ankleLimitY), z, w) : baseWeights;
  const shortCutFactor = smoothBodyStep(.8, .65, cut.to / dims.thigh);
  let bindPart = value8 => mesh.weigh(value8, weigh);
  if (cut.swing) {
    const {
      from,
      o: swing
    } = cut.swing;
    const thigh = dims.thigh;
    const apply = value8 => Math.max(smoothBodyStep(.25, -.5, Math.sin(value8)), smoothBodyStep(.1, .6, Math.cos(value8)));
    const apply2 = value8 => mixBodyValue(from, Math.max(from, hipY2 - crotchY + .014 * height), apply(value8));
    const value5 = smoothBodyStep(-.01 * height, .04 * height, cut.to - thigh);
    const value6 = fullLength ? weigh : (x, y, z, w) => weigh(x, Math.max(y, hipY2 - thigh + mixBodyValue(.045 * height * (1 - value5), -.02 * height, smoothBodyStep(.02 * height, -.04 * height, z))), z, w);
    const value7 = outfit.panels("leg", legPanelAngles, (x, y, z) => {
      restSurface(mixBodyValue(apply2(y), cut.to, x), y, z);
      z[0] = Math.max(z[0], .002 * height);
    }, weigh, swing, value8 => {
      const value9 = smoothBodyStep(.2, -.8, Math.sin(value8));
      const value10 = smoothBodyStep(.2, .8, Math.cos(value8));
      const value11 = smoothBodyStep(.2, .8, -Math.cos(value8));
      return {
        flare: mixBodyValue(1, .45, value9) * mixBodyValue(1, .5, value10) * mixBodyValue(1, .45, value11 * shortCutFactor),
        give: mixBodyValue(1, .6, value9) * mixBodyValue(1, mixBodyValue(.15, .6, value5), value10)
      };
    }, [1, -1], value6);
    bindPart = value8 => {
      mesh.weigh(value8, weigh);
      outfit.join(value8, value7, legPanelAngles, value9 => {
        const value10 = value9 * 3;
        const ratio = (hipY2 - mesh.pos[value10 + 1]) / cosLeg;
        const angle = Math.atan2(mesh.pos[value10] - hipHalf - sinLeg * Math.max(0, ratio), mesh.pos[value10 + 2]);
        const value11 = apply2(angle);
        return [(ratio - value11) / (cut.to - value11), angle];
      });
    };
  }
  const canMirror = outfit.detail < 2 && !cut.under.some(item2 => tuckAngles.some(item3 => Math.abs(item2.tuck(item3) - item2.tuck(-item3)) > .05));
  const tuckBlend = (first, second) => smoothBodyStep(.7, .96, first.tuck(second));
  const frontDepth = new Float32Array(rows + 1);
  const vertexRanges = [];
  const buildLeg = function* (value8) {
    const value9 = canMirror ? [1, -1] : [value8 ? -1 : 1];
    const legFoldField = new LegFoldField(cut.folds[value8].map(item2 => ({
      ...item2,
      w: item2.w * foldScale
    })), width, height, waistToHip + .004, cut.crisp);
    const float32Array = new Float32Array(bodyRadii.length);
    const float32Array2 = new Float32Array(bodyRadii.length);
    const float32Array3 = new Float32Array(bodyRadii.length);
    const values = new Float32Array(bodyRadii.length).fill(1);
    const float32Array4 = new Float32Array(bodyRadii.length * 3);
    const value10 = Array.from({
      length: stride
    }, (first, second) => {
      let result3 = 0;
      for (const item2 of [-2, -1, 0, 1, 2]) {
        result3 += legFoldField.at((second + columns + item2 * columns / 60) % columns / columns * width, length + .004) / 5;
      }
      return (cut.lift?.(value8, angleAt(second)) ?? 0) + .6 * foldDepth * result3 * mixBodyValue(.35, 1, smoothBodyStep(-.9, 0, Math.sin(angleAt(second))));
    });
    const float32Array5 = new Float32Array(0);
    const options2 = {
      hem: float32Array5,
      slit: float32Array5,
      middle: float32Array5
    };
    const value11 = cut.bends && new LegFoldField(cut.bends[value8].map(item2 => ({
      ...item2,
      w: item2.w * foldScale
    })), width, height, waistToHip + .004, cut.crisp);
    const value12 = outfit.atlas.rect(width, atlasHeight, cut.dens, (x, y, z) => {
      cut.paint(x, y, z, options2, legFoldField, value8);
      value11?.etch(z, y);
    });
    const value13 = mesh.grid(rows, columns, (x, y, z) => {
      const value39 = x * stride + y;
      const value40 = angleAt(y);
      const value41 = fullLength ? 0 : value10[y] * smoothBodyStep(.075 * height, cut.to, distances[x] - waistToHip);
      const value42 = float32Array2[value39] = distances[x] - value41;
      const value43 = writeRay(value42, value40, ray);
      const value44 = value41 ? sampleGrid(bodyRadii, value42, value40) : bodyRadii[value39];
      const maxValue3 = Math.max(radii[value39], value44 + .0025 * height);
      const value45 = ray[1] < crotchY ? Math.max(Math.min(value43, value44), smoothFieldMinimum(maxValue3, value43, .03 * height)) : Math.min(value43, maxValue3);
      z[0] = ray[0] + ray[3] * value45;
      z[1] = ray[1] + ray[4] * value45;
      z[2] = ray[2] + ray[5] * value45;
      const value46 = smoothBodyStep(crotchY - .04 * height, crotchY + .01 * height, z[1]);
      const value47 = z[2] > 0 ? 0 : 2;
      const value48 = rowExtrema[x][value47 + 1];
      if (value46 > 0 && z[0] < rowExtrema[x][value47]) {
        z[2] = mixBodyValue(z[2], value48 * mixBodyValue(.985, 1, smoothBodyStep(crotchY + .03 * height, crotchY + .08 * height, z[1])), value46 * (value47 ? .8 : 1) * smoothBodyStep(.02, .42, z[2] / value48));
      }
      const value49 = float32Array3[value39] = legFoldField.at(y / columns * width, distances[x] + .004) * (cut.calm?.(distances[x] - waistToHip, value40) ?? 1) * mixBodyValue(smoothBodyStep(0, .03 * height, z[0]), 1, smoothBodyStep(crotchY + .012 * height, crotchY - .02 * height, z[1]));
      const maxValue4 = Math.max(foldDepth * (.36 * unitBodyValue((value45 - value44) / (.014 * height)) * smoothBodyStep(.03 * height, .1 * height, distances[x]) - value49), value44 + (fullLength ? .002 : mixBodyValue(.002, .0075, smoothBodyStep(.04 * height, .16 * height, distances[x] - waistToHip))) * height - value45);
      float32Array[value39] = value45 + maxValue4;
      const items5 = [z[0] + ray[3] * maxValue4, z[1] + ray[4] * maxValue4, z[2] + ray[5] * maxValue4];
      if (z[1] < crotchY) {
        items5[0] = Math.max(items5[0], .0012 * height);
      }
      for (const item2 of cut.under) {
        const [value50, value51] = trunk.where(items5[0], items5[1], items5[2]);
        for (const item3 of value9) {
          const value52 = value51 * item3;
          const value53 = item2.hemAt(value52);
          const distance = Math.hypot(items5[0], items5[2]);
          const value54 = tuckBlend(item2, value52);
          const value55 = item2.r0(Math.max(value50, value53), value52) - .009 * height + Math.max(0, (value53 - value50) * trunk.unit - .016 * height) + .06 * height * value54;
          if (value55 > .02 * height && distance > value55) {
            items5[0] *= value55 / distance;
            items5[2] *= value55 / distance;
          }
          values[value39] = Math.min(values[value39], (value53 - value50) * trunk.unit + value54);
        }
      }
      float32Array4.set(items5, value39 * 3);
      if (items5[0] < .034 * height) {
        frontDepth[x] = Math.max(frontDepth[x], items5[2]);
      }
    });
    for (let index4 = 0; index4 < values.length; index4++) {
      mesh.lie[value13.v0 + index4] = limbDepthOffset(-values[index4]);
    }
    yield;
    mesh.gridNormals(value13, rows, columns, true);
    mesh.smo.set(mesh.nrm.subarray(value13.v0 * 3, value13.v1 * 3), value13.v0 * 3);
    smoothGridNormals(mesh, value13, rows, columns, true);
    mesh.pos.set(float32Array4, value13.v0 * 3);
    mesh.gridNormals(value13, rows, columns, true);
    alignGridDiagonals(mesh, value13, rows, columns);
    mesh.map(value13, value12, (item2, index10, item3, item4, item5) => {
      const value39 = item2 - value13.v0;
      item5[0] = value39 % stride / columns * width;
      item5[1] = clampBodyValue(length - distances[Math.floor(value39 / stride)] + .004, 0, atlasHeight);
    });
    bindPart(value13);
    yield;
    const apply3 = (x, y, z) => 1 - Math.max(.36 * smoothBodyStep(.03 * height, 0, x), .34 * smoothBodyStep(.1, -.6, z) * mixBodyValue(1, .3, smoothBodyStep(crotchY - .06 * height, crotchY - .3 * height, y))) * smoothBodyStep(crotchY + .03 * height, crotchY - .02 * height, y);
    mesh.tint(value13, (x, y, z, w) => {
      const value39 = w - value13.v0;
      return (1 - .16 * float32Array3[value39]) * apply3(x, y, mesh.nrm[w * 3]) * mixBodyValue(.68, 1, smoothBodyStep(-.002 * height, .018 * height, values[value39]));
    });
    if (value11) {
      const length2 = bodyRadii.length;
      const value14 = mesh.nrm.slice(value13.v0 * 3, (value13.v0 + length2) * 3);
      const value15 = .8 * dims.thigh;
      const apply4 = value39 => fullLength && distances[Math.floor(value39 / stride)] - waistToHip > value15 ? kneeFlex : hipFlex;
      const float64Array = new Float64Array(8);
      const float32Array6 = new Float32Array(length2);
      for (let index5 = 0; index5 < length2; index5++) {
        if (index5 % 700 === 699) {
          yield;
        }
        const value16 = distances[Math.floor(index5 / stride)] - waistToHip;
        const value17 = angleAt(index5 % stride);
        const cosine = Math.cos(value17);
        const value18 = float32Array4[index5 * 3];
        const value19 = index5 * 3;
        const value20 = smoothBodyStep(-.03 * height, .012 * height, value16) * smoothBodyStep(.002 * height, .03 * height, value18) * (fullLength ? smoothBodyStep(0, .05 * height, Math.abs(value16 - value15)) : 1) * (cut.calm?.(value16, value17) ?? 1);
        const value21 = value11.at(index5 % stride / columns * width, distances[Math.floor(index5 / stride)] + .004) * value20;
        const maxValue = Math.max(0, float32Array[index5] - bodyRadii[index5] - (fullLength ? .004 : mixBodyValue(.004, .0145, smoothBodyStep(cut.to - .15 * height, cut.to - .1 * height, value16))) * height);
        const value22 = values[index5] < 1 ? smoothBodyStep(.22 * height, .08 * height, values[index5]) : 0;
        const value23 = apply4(index5) === kneeFlex ? .7 * smoothBodyStep(.08 * height, .02 * height, Math.abs(value16 - dims.thigh)) : mixBodyValue(.4, 1, value22) * smoothBodyStep(.95 * dims.thigh, .7 * dims.thigh, value16);
        const value24 = apply4(index5) === hipFlex ? (fullLength ? mixBodyValue(.017, .03, value22) * height * smoothBodyStep(.12 * height, .04 * height, value16) : .017 * height * smoothBodyStep(.075 * height, .03 * height, value16) * smoothBodyStep(.12 * height, .17 * height, cut.to - value16)) * smoothBodyStep(-.03 * height, 0, value16) * smoothBodyStep(-.1, .5, cosine) * smoothBodyStep(.006 * height, .035 * height, value18) : 0;
        const value25 = Math.max(-maxValue, foldDepth * (.6 * value20 * float32Array3[index5] - 1.2 * value21) - maxValue * value23 * smoothBodyStep(-.5, .35, cosine) * smoothBodyStep(.002 * height, .03 * height, value18)) - value24;
        const value26 = fullLength ? 0 : height * smoothBodyStep(.09 * height, 0, cut.to - value16) * mixBodyValue(.022 * smoothBodyStep(.5, -.3, Math.sin(value17)) * smoothBodyStep(-.7, 0, cosine), -.03 * smoothBodyStep(-.1, .6, cosine), shortCutFactor);
        writeRay(float32Array2[index5], value17, ray);
        const value27 = body.work(float32Array4[value19], float32Array4[value19 + 1], float32Array4[value19 + 2], float64Array);
        const value28 = value27 && float64Array[3] === apply4(index5) ? value27 : 0;
        for (let index6 = 0; index6 < 3; index6++) {
          mesh.pos[(value13.v0 + index5) * 3 + index6] = float32Array4[value19 + index6] + ray[3 + index6] * value25 + float64Array[index6] * value28;
        }
        mesh.pos[(value13.v0 + index5) * 3] -= sinLeg * value26;
        mesh.pos[(value13.v0 + index5) * 3 + 1] += cosLeg * value26;
        float32Array6[index5] = .35 * value21 - .15 * float32Array3[index5] * value20;
      }
      mesh.gridNormals(value13, rows, columns, true);
      for (let index7 = 0; index7 < length2; index7++) {
        const value29 = index7 * 3;
        const value30 = (value13.v0 + index7) * 3;
        const nrm = mesh.nrm;
        const pos = mesh.pos;
        mesh.gives.set(value13.v0 + index7, [pos[value30] - float32Array4[value29], pos[value30 + 1] - float32Array4[value29 + 1], pos[value30 + 2] - float32Array4[value29 + 2], apply4(index7), nrm[value30] - value14[value29], nrm[value30 + 1] - value14[value29 + 1], nrm[value30 + 2] - value14[value29 + 2], float32Array6[index7]]);
      }
      mesh.pos.set(float32Array4, value13.v0 * 3);
      mesh.nrm.set(value14, value13.v0 * 3);
      yield;
    }
    mesh.each(value13, (x, y, z) => {
      const value39 = mesh.smo[x * 3];
      if (y < .05 * height && Math.abs(z - crotchY + .04 * height) < .07 * height && value39 < .15 || !fullLength && z < crotchY && value39 < -.3) {
        mesh.srf[x * 3 + 2] = -1;
      }
    });
    mesh.clip(value13, value39 => -value39, stride);
    const value31 = cut.slit?.(value8);
    if (value31) {
      const value32 = (value31[0] + Math.PI / 2) / bottomFullTurn * width;
      mesh.clip(value13, (x, y, z, w) => value31[1] * (1 - ((mesh.uv[w * 2 + 1] - .004) / value31[2]) ** 1.4) - Math.abs(mesh.uv[w * 2] - value32), stride);
    }
    mesh.each(value13, (first, second) => {
      if (second < 1e-5) {
        const value39 = first * 3;
        mesh.pos[value39] = 0;
        mesh.nrm[value39] = 0;
        const ratio = 1 / (Math.hypot(mesh.nrm[value39 + 1], mesh.nrm[value39 + 2]) || 1);
        mesh.nrm[value39 + 1] *= ratio;
        mesh.nrm[value39 + 2] *= ratio;
        outfit.middle(first);
      }
    });
    const values2 = outfit.border(value13, width).slice();
    const items = [];
    const items2 = [];
    const items3 = [];
    const items4 = [];
    for (let index8 = 0; index8 < values2.length; index8 += 2) {
      const value33 = values2[index8];
      const value34 = values2[index8 + 1];
      const maxValue2 = Math.max(mesh.uv[value33 * 2 + 1], mesh.uv[value34 * 2 + 1]);
      if (mesh.pos[value33 * 3] < 1e-5 && mesh.pos[value34 * 3] < 1e-5) {
        items4.push(value33, value34);
        continue;
      }
      items.push(value33, value34);
      if (maxValue2 < .0042) {
        items2.push(value33, value34);
      } else {
        if (maxValue2 < atlasHeight * .6) {
          items3.push(value33, value34);
        }
      }
    }
    options2.hem = outfit.lines(items2);
    options2.slit = outfit.lines(items3);
    options2.middle = outfit.lines(items4);
    const value35 = (cut.thick ?? .0055) * (height / 1.9);
    const value36 = cut.swing && !fullLength ? paddedWaistToHip - .035 * height : fullLength && value31 ? length - value31[2] - .05 * height : 0;
    mesh.rim(items, value35, value36 ? 0 : cut.lining ?? .07, .7);
    if (value36) {
      let result2 = 2;
      for (; result2 < rows - 2 && distances[result2] > value36;) {
        result2++;
      }
      const value37 = mesh.nv * 3;
      outfit.inside(value13, columns, result2, value35, true);
      const value38 = hipY2 - (value36 - waistToHip) * cosLeg;
      for (let index9 = value37; index9 < mesh.nv * 3; index9++) {
        mesh.col[index9] = Math.min(1, mesh.col[index9] * mixBodyValue(1.3, .03, smoothBodyStep(value38 - .075 * height, value38 - .012 * height, mesh.pos[index9 - index9 % 3 + 1])));
      }
    }
    value13.v1 = mesh.nv;
    value13.i1 = mesh.ni;
    mesh.each(value13, (x, y, z, w) => {
      let result3 = 0;
      if (z > lowestShirtHemY - .014 * height) {
        for (const item2 of cut.under) {
          for (const item3 of value9) {
            const value39 = Math.atan2(y, w) * item3;
            const value40 = body.y(.5) + item2.hemAt(value39) * trunk.unit;
            result3 = Math.max(result3, smoothBodyStep(value40 - .014 * height, value40 + .002 * height, z) * (1 - tuckBlend(item2, value39)));
          }
        }
      }
      mesh.ink[x] *= (1 - result3) * smoothBodyStep(.02 * height, .06 * height, Math.hypot(y, (z - crotchY) * .8, w * .5));
    });
    mesh.drop(value13, value39 => mesh.pos[value39 * 3 + 1] > cullAboveY);
    vertexRanges[value8] = [value13.v0, value13.v0 + bodyRadii.length];
    if (value8) {
      outfit.flip(value13);
    } else {
      if (canMirror) {
        outfit.twin(value13);
      }
    }
    return makeSurface(float32Array, float32Array2);
  };
  const surfaces = [];
  for (const item of canMirror ? [0] : [0, 1]) {
    surfaces.push(yield* buildLeg(item));
    yield;
  }
  const frontAtY = value8 => {
    const value9 = value8 > hipY2 ? waistY - value8 : waistToHip + (hipY2 - value8) / cosLeg;
    let result2 = 0;
    for (; result2 < rows - 1 && distances[result2 + 1] > value9;) {
      result2++;
    }
    return mixBodyValue(frontDepth[result2], frontDepth[result2 + 1], unitBodyValue((distances[result2] - value9) / (distances[result2] - distances[result2 + 1])));
  };
  return {
    at: surfaces[0],
    cling: bindPart,
    front: frontAtY,
    both: callback => surfaces.forEach((item2, index4) => {
      const value8 = callback(item2, index4);
      if (index4) {
        outfit.flip(value8);
      }
      mesh.ride(value8, ...vertexRanges[index4]);
      if (surfaces.length < 2) {
        outfit.twin(value8);
      }
    })
  };
}

export { LegFoldField, buildBottomMesh, buildLegWrap, legWrapAngle }
