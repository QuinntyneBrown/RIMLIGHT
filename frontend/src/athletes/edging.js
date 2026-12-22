// Follow garment openings with folded and torn edges. See issues 075.

import { addScaledPoint, crossPoints, normalizePoint } from './vectors.js'
import { mixBodyValue } from './fields.js'

const dotPoints = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function sampleTrimPath(outfit, edges, spacing, closed = false) {
  const {
    g: mesh
  } = outfit;
  const count = edges.length;
  const apply = (first, second) => [first[second * 3], first[second * 3 + 1], first[second * 3 + 2]];
  let values = [edges[0][0], ...edges.map(item2 => item2[1])];
  const closed2 = outfit.name(values[0]) === outfit.name(values[count]);
  if (closed2) {
    let result = 0;
    for (let index = 1; index < count; index++) {
      if (mesh.pos[values[index] * 3 + 2] > 0 && mesh.pos[values[index] * 3 + 1] < mesh.pos[values[result] * 3 + 1]) {
        result = index;
      }
    }
    values = [...values.slice(result, count), ...values.slice(0, result + 1)];
  }
  const items = [0];
  for (let index2 = 1; index2 <= count; index2++) {
    items.push(items[index2 - 1] + Math.hypot(...addScaledPoint(apply(mesh.pos, values[index2]), apply(mesh.pos, values[index2 - 1]), -1)));
  }
  const item = items[count];
  const maxValue = Math.max(6, Math.round(item / spacing));
  const items2 = [];
  const items3 = [];
  for (let index3 = 0, index4 = 0; index3 <= maxValue; index3++) {
    const value = index3 / maxValue * item;
    for (; index4 < count - 1 && items[index4 + 1] < value;) {
      index4++;
    }
    const ratio = (value - items[index4]) / (items[index4 + 1] - items[index4] || 1);
    const value2 = values[index4];
    const value3 = values[index4 + 1];
    const apply2 = value10 => {
      const value11 = apply(mesh.smo, value10);
      if (dotPoints(value11, value11) > .1) {
        return value11;
      }
      return apply(mesh.nrm, value10);
    };
    items2.push(addScaledPoint(addScaledPoint([0, 0, 0], apply(mesh.pos, value2), 1 - ratio), apply(mesh.pos, value3), ratio));
    items3.push(addScaledPoint(addScaledPoint([0, 0, 0], apply2(value2), 1 - ratio), apply2(value3), ratio));
  }
  const apply3 = (first, second) => closed2 ? ((first + second) % maxValue + maxValue) % maxValue : Math.min(maxValue, Math.max(0, first + second));
  const items4 = items2.map((item2, index6) => normalizePoint(addScaledPoint(addScaledPoint(items3[index6], items3[apply3(index6, 1)]), items3[apply3(index6, -1)])));
  const items5 = [];
  const items6 = [];
  for (let index5 = 0; index5 <= maxValue; index5++) {
    const value4 = normalizePoint(addScaledPoint(items2[index5], items2[apply3(index5, -1)], -1));
    const value5 = normalizePoint(addScaledPoint(items2[apply3(index5, 1)], items2[index5], -1));
    const value6 = !closed2 && (index5 === 0 || index5 === maxValue);
    const value7 = value6 ? index5 ? value4 : value5 : normalizePoint(addScaledPoint(value4, value5));
    const value8 = closed && (index5 === 0 || index5 === maxValue) ? 1 / Math.max(.5, Math.sqrt((1 + dotPoints(value4, value5)) / 2)) : 1;
    const value9 = normalizePoint(crossPoints(items4[index5], value7));
    items5.push(value7);
    items6.push([value9[0] * value8, value9[1] * value8, value9[2] * value8]);
  }
  return {
    P: items2,
    N: items4,
    I: items6,
    D: items5,
    L: item,
    closed: closed2
  };
}
function buildTrimStrip(outfit, layer, path, profile, options2 = {}) {
  const {
    g: mesh
  } = outfit;
  const segments = path.P.length - 1;
  const values = profile(segments >> 1);
  const value = values.length - 1;
  const value2 = options2.from ?? 1;
  const float64Array = new Float64Array(3);
  const float64Array2 = new Float64Array(3);
  const items = [0];
  for (let index = 1; index <= value; index++) {
    items.push(items[index - 1] + (index > value2 ? Math.hypot(values[index][0] - values[index - 1][0], values[index][1] - values[index - 1][1]) : 0));
  }
  const items2 = path.P.map((item, index2) => profile(index2));
  const value3 = options2.paint ? outfit.atlas.rect(path.L, items[value], options2.dens ?? 900, options2.paint) : null;
  const value4 = mesh.grid(value, segments, (x, y, z) => {
    const [value5, value6] = items2[y][x];
    const value7 = path.P[y];
    const value8 = path.I[y];
    const value9 = path.N[y];
    let result = value8[0] * value5;
    let result2 = value8[1] * value5;
    let result3 = value8[2] * value5;
    if (value5 > .002) {
      layer.at(...outfit.trunk.where(value7[0], value7[1], value7[2]), float64Array);
      layer.at(...outfit.trunk.where(value7[0] + result, value7[1] + result2, value7[2] + result3), float64Array2);
      result = float64Array2[0] - float64Array[0];
      result2 = float64Array2[1] - float64Array[1];
      result3 = float64Array2[2] - float64Array[2];
    }
    z[0] = value7[0] + result + value9[0] * value6;
    z[1] = value7[1] + result2 + value9[1] * value6;
    z[2] = value7[2] + result3 + value9[2] * value6;
  });
  mesh.gridNormals(value4, value, segments, path.closed);
  if (value3) {
    mesh.map(value4, value3, (item, index2, item2, item3, item4) => {
      const value5 = item - value4.v0;
      item4[0] = value5 % (segments + 1) / segments * path.L;
      item4[1] = items[Math.floor(value5 / (segments + 1))];
    });
  }
  mesh.tint(value4, (x, y, z, w) => values[Math.floor((w - value4.v0) / (segments + 1))][2] ?? 1);
  layer.cling(value4);
  return value4;
}
const trimProfile = (width, thickness, inset = width * .7, rounded = true) => rounded ? [[inset, -thickness * 1.1 - inset * .25, .4], [.001, -thickness * 1.1, .66], [-.0024, -thickness * .4, .84], [-.0014, .0022], [width * .38, .0036], [width * .86, .0028, .96], [width, 3e-4, .7]] : [[inset, -thickness * 1.1 - inset * .25, .4], [.001, -thickness * 1.1, .66], [-.0022, 4e-4], [width * .4, .0036], [width, 3e-4, .8]];
function buildTornEdge(outfit, layer, path, random, thickness, options2) {
  const {
    g: mesh
  } = outfit;
  const value = path.P.length - 1;
  const items = [0, 1, 2].map(() => random.range(0, 6.28));
  const items2 = path.P.map((item, index2) => {
    const value11 = index2 / value * Math.PI * 2;
    return .0036 * (1 + .32 * Math.sin(value11 * 3 + items[0]) + .26 * Math.sin(value11 * 7 + items[1]) + .2 * Math.sin(value11 * 13 + items[2]));
  });
  outfit.dye(options2.cloth, 0, .3, .9);
  buildTrimStrip(outfit, layer, path, value11 => {
    const value12 = items2[value11 % value || 0];
    return [[.034, -thickness - .01, .4], [.002, -thickness, .6], [-value12 * 1.1, -thickness * .3, .8], [-value12 * 1.7, value12 * .7], [-value12 * .9, value12 * 1.7, 1.04], [value12 * .4, value12 * 1.7, 1.02], [value12 * 1.1, value12 * .8, .82], [value12 * .8, 3e-4, .6]];
  });
  if (outfit.detail < 2) {
    return;
  }
  const hull = mesh.hull;
  const callback = outfit.swell(layer.weigh);
  const float64Array = new Float64Array(6);
  mesh.hull = false;
  outfit.dye(options2.thread, 0, .3, 0);
  for (let index = 0; index < path.L;) {
    index += random.range(.004, .022) * (outfit.detail > 2 ? 1 : 2);
    const minValue = Math.min(value, Math.round(index / path.L * value));
    const value2 = random.next() < .14 ? random.range(.022, .04) : random.range(.006, .017);
    const value3 = addScaledPoint(path.P[minValue], path.I[minValue], -items2[minValue] * 1.2);
    const value4 = random.range(-.8, .8);
    const value5 = random.range(.05, .7);
    const value6 = normalizePoint(addScaledPoint(addScaledPoint(addScaledPoint([0, 0, 0], path.I[minValue], -1), path.D[minValue], value4), path.N[minValue], value5));
    const value7 = addScaledPoint(value3, value6, value2 * .55);
    const value8 = addScaledPoint(addScaledPoint(value3, value6, value2 * .8), [0, -1, 0], value2 * mixBodyValue(.25, .7, random.next()));
    const value9 = mesh.sweep([value3, value7, value8], value11 => [mixBodyValue(85e-5, 4e-4, value11), mixBodyValue(85e-5, 4e-4, value11)], 3, {});
    const value10 = callback(value3[0], value3[1], value3[2], float64Array);
    layer.cling(value9);
    mesh.each(value9, value11 => {
      for (let index2 = 0; index2 < 4; index2++) {
        mesh.si[value11 * 4 + index2] = mesh.si[value9.v0 * 4 + index2];
        mesh.sw[value11 * 4 + index2] = mesh.sw[value9.v0 * 4 + index2];
      }
      if (value10) {
        mesh.gives.set(value11, [float64Array[0] * value10, float64Array[1] * value10, float64Array[2] * value10, float64Array[3], 0, 0, 0]);
      }
    });
  }
  mesh.hull = hull;
}

export { buildTornEdge, buildTrimStrip, sampleTrimPath, trimProfile }
