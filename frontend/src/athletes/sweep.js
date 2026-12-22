// Path resampling and curved accessory surfaces. See issues 077.

import { addScaledPoint, crossPoints, mixPoints, normalizePoint, pointDistance } from './vectors.js'
import { unitBodyValue } from './fields.js'

const accessoryFullTurn = Math.PI * 2;
const clothShadow = alpha => `rgba(34,14,52,${alpha})`;
function resamplePath(points, segments, closed = false) {
  const path = closed ? [...points, points[0]] : points;
  const distances = [0];
  for (let index = 1; index < path.length; index++) {
    distances.push(distances[index - 1] + pointDistance(path[index], path[index - 1]));
  }
  const result = [];
  const total = distances[distances.length - 1];
  let edge = 0;
  for (let index2 = 0; index2 < (closed ? segments : segments + 1); index2++) {
    const value = index2 / segments * total;
    for (; edge < path.length - 2 && distances[edge + 1] < value;) {
      edge++;
    }
    result.push(mixPoints(path[edge], path[edge + 1], unitBodyValue((value - distances[edge]) / (distances[edge + 1] - distances[edge] || 1))));
  }
  return result;
}
const fieldNormal = (field, point) => {
  const distance = field(point[0], point[1], point[2]);
  return normalizePoint([field(point[0] + .004, point[1], point[2]) - distance, field(point[0], point[1] + .004, point[2]) - distance, field(point[0], point[1], point[2] + .004) - distance]);
};
function sweepProfile(mesh, points, normals, segments, profile, options2 = {}) {
  const length = points.length;
  const value = options2.closed ? length : length - 1;
  const items = [];
  const items2 = [];
  const items3 = [];
  const value2 = segments + 1;
  for (let index = 0; index < length; index++) {
    const point = points[index > 0 ? index - 1 : options2.closed ? length - 1 : 0];
    const point2 = points[index < length - 1 ? index + 1 : options2.closed ? 0 : length - 1];
    const value3 = normalizePoint(addScaledPoint(point2, point, -1));
    const normal = normals[index % normals.length];
    const value4 = normalizePoint(addScaledPoint(normal, value3, -(normal[0] * value3[0] + normal[1] * value3[1] + normal[2] * value3[2])));
    items3.push(value3);
    items2.push(value4);
    items.push(crossPoints(value4, value3));
  }
  const float64Array = new Float64Array(2);
  const value5 = mesh.grid(value, segments, (x, y, z) => {
    const value15 = x % length;
    profile(x / value, y % segments / segments, float64Array);
    for (let index7 = 0; index7 < 3; index7++) {
      z[index7] = points[value15][index7] + items[value15][index7] * float64Array[0] + items2[value15][index7] * float64Array[1];
    }
  });
  mesh.gridNormals(value5, value, segments, true);
  if (options2.closed) {
    for (let index2 = 0; index2 < value2 * 3; index2++) {
      const value6 = value5.v0 * 3 + index2;
      const value7 = value6 + value * value2 * 3;
      const ratio = (mesh.nrm[value6] + mesh.nrm[value7]) / 2;
      mesh.nrm[value6] = mesh.nrm[value7] = ratio;
    }
  }
  if (options2.skin) {
    const {
      rect,
      uv
    } = options2.skin;
    mesh.map(value5, rect, (item2, index7, item3, item4, item5) => {
      const value15 = item2 - value5.v0;
      uv(Math.floor(value15 / value2) / value, value15 % value2 / segments, item5);
    });
  }
  if (!options2.closed) {
    for (const item of [-1, 1]) {
      const value8 = item > 0 ? value : 0;
      const value9 = items3[value8];
      const value10 = value5.v0 + value8 * value2;
      const items4 = [];
      const value11 = mesh.dup(value10);
      const items5 = [0, 0, 0];
      for (let index3 = 0; index3 < segments; index3++) {
        const value12 = mesh.dup(value10 + index3);
        items4.push(value12);
        for (let index4 = 0; index4 < 3; index4++) {
          items5[index4] += mesh.pos[value12 * 3 + index4] / segments;
          mesh.smo[value12 * 3 + index4] = mesh.smo[(value10 + index3) * 3 + index4] = (mesh.nrm[value12 * 3 + index4] + value9[index4] * item) * .7;
          mesh.nrm[value12 * 3 + index4] = value9[index4] * item;
        }
      }
      for (let index5 = 0; index5 < 3; index5++) {
        mesh.smo[(value10 + segments) * 3 + index5] = mesh.smo[value10 * 3 + index5];
        mesh.pos[value11 * 3 + index5] = items5[index5];
        mesh.nrm[value11 * 3 + index5] = value9[index5] * item;
      }
      for (let index6 = 0; index6 < segments; index6++) {
        const value13 = items4[index6];
        const value14 = items4[(index6 + 1) % segments];
        if (item > 0) {
          mesh.tri(value11, value13, value14);
        } else {
          mesh.tri(value11, value14, value13);
        }
      }
    }
  }
  mesh.end(value5);
  if (options2.skin) {
    mesh.mapped[mesh.mapped.length - 1].v1 = value5.v1;
  }
  return value5;
}
const superellipseProfile = (radiusU, radiusV, exponent) => (first, second) => {
  const cosine = Math.cos(first * accessoryFullTurn);
  const sine = Math.sin(first * accessoryFullTurn);
  const ratio = 1 / Math.pow(Math.abs(cosine) ** exponent + Math.abs(sine) ** exponent, 1 / exponent);
  second[0] = cosine * ratio * radiusU;
  second[1] = sine * ratio * radiusV;
};
function buildOvalRing(mesh, center, axisU, axisV, radiusU, radiusV, thickness, aspect, segments, sides) {
  const path = Array.from({
    length: segments
  }, (first, second) => {
    const value = (second + .5) / segments * accessoryFullTurn;
    return addScaledPoint(addScaledPoint(center, axisU, Math.cos(value) * radiusU), axisV, Math.sin(value) * radiusV);
  });
  return mesh.sweep(path, () => [thickness, thickness * aspect], sides, {
    closed: true,
    up: normalizePoint(crossPoints(axisU, axisV))
  });
}

export { accessoryFullTurn, buildOvalRing, clothShadow, fieldNormal, resamplePath, superellipseProfile, sweepProfile }
