// Body surface blending, curvature shading and tapered marks. See issues 074.

import { mixBodyValue, smoothBodyStep } from './fields.js'

function shadeSurfaceCurvature(mesh, part, field, height, strength, step = .0066 * height) {
  const factor = 2 * height / (step * step);
  mesh.each(part, (x, y, z, w) => {
    const value = strength(x, z);
    if (value <= 0) {
      return;
    }
    const value2 = factor * ((field(y + step, z - step, w - step) + field(y - step, z - step, w + step) + field(y - step, z + step, w - step) + field(y + step, z + step, w + step)) / 4 - field(y, z, w)) - height / Math.max(.012 * height, Math.hypot(y, w));
    tintSkinCrease(mesh, x, value * smoothBodyStep(-12, -78, value2), value * smoothBodyStep(12, 60, value2));
  });
}
function blendRadialNormals(mesh, part, section) {
  mesh.each(part, (x, y, z, w) => {
    const value = x * 3;
    const [value2, value3, value4] = section(z);
    const ratio = y / (value3 * value3);
    const value5 = w - value2;
    const value6 = Math.hypot(ratio, value5) || 1;
    const value7 = mixBodyValue(mesh.nrm[value], ratio / value6, value4);
    const value8 = mesh.nrm[value + 1] * (1 - value4);
    const value9 = mixBodyValue(mesh.nrm[value + 2], value5 / value6, value4);
    const value10 = Math.hypot(value7, value8, value9) || 1;
    mesh.smo[value] = value7 / value10;
    mesh.smo[value + 1] = value8 / value10;
    mesh.smo[value + 2] = value9 / value10;
  });
}
function tintSkinCrease(mesh, vertex, shade, light = 0) {
  const offset = vertex * 3;
  mesh.col[offset] *= 1 - .1 * shade + .03 * light;
  mesh.col[offset + 1] *= 1 - .2 * shade + .03 * light;
  mesh.col[offset + 2] *= 1 - .19 * shade + .02 * light;
  mesh.srf[offset + 2] += .24 * shade - .12 * light;
}
function shadeFinger(mesh, vertex, strength) {
  const offset = vertex * 3;
  const shade = .46 * strength;
  mesh.col[offset] *= 1 - shade * .55;
  mesh.col[offset + 1] *= 1 - shade;
  mesh.col[offset + 2] *= 1 - shade * .92;
}
function blendSkinSurface(mesh, part, field, distance, include = () => true, relief = 0, axis = null) {
  const positions2 = mesh.pos;
  const normals = mesh.nrm;
  mesh.each(part, (x, y, z, w) => {
    if (!include(z)) {
      return;
    }
    const value = field(y, z, w);
    if (value >= distance) {
      return;
    }
    const value2 = x * 3;
    if (relief) {
      mesh.srf[value2 + 2] += relief * smoothBodyStep(distance, distance * .4, value);
    }
    if (value <= -distance * .2) {
      mesh.ink[x] = 0;
      return;
    }
    const ratio = (distance - Math.max(0, value)) ** 2 / (4 * distance);
    const value3 = axis ? .5 * smoothBodyStep(.25, .7, normals[value2] * axis[0] + normals[value2 + 1] * axis[1] + normals[value2 + 2] * axis[2]) : 0;
    positions2[value2] += normals[value2] * ratio;
    positions2[value2 + 1] += normals[value2 + 1] * ratio;
    positions2[value2 + 2] += normals[value2 + 2] * ratio;
    mesh.ink[x] *= Math.max(value3, smoothBodyStep(distance * .1, distance * .95, value));
  });
}
function tintPalm(mesh, vertex, palm, finger, lightening) {
  const offset = vertex * 3;
  const value = lightening * palm;
  const value2 = .5 * palm + .5 * finger;
  mesh.col[offset] *= (1 + .95 * value) * (1 + .02 * value2);
  mesh.col[offset + 1] *= (1 + 1.05 * value) * (1 - .085 * value2);
  mesh.col[offset + 2] *= (1 + 1.3 * value) * (1 - .075 * value2);
}
function paintTaperedStroke(ctx, points, width, taper = .12) {
  const left = [];
  const right = [];
  points.forEach((item, index) => {
    const point = points[Math.max(0, index - 1)];
    const point2 = points[Math.min(points.length - 1, index + 1)];
    const value = point2[0] - point[0];
    const value2 = point2[1] - point[1];
    const value3 = Math.hypot(value, value2) || 1;
    const value4 = width * .5 * (taper + (1 - taper) * Math.sin(Math.PI * index / (points.length - 1)));
    left.push([item[0] - value2 / value3 * value4, item[1] + value / value3 * value4]);
    right.push([item[0] + value2 / value3 * value4, item[1] - value / value3 * value4]);
  });
  ctx.beginPath();
  [...left, ...right.reverse()].forEach(([item, item2], index) => index ? ctx.lineTo(item, item2) : ctx.moveTo(item, item2));
  ctx.closePath();
  ctx.fill();
}

export { blendRadialNormals, blendSkinSurface, paintTaperedStroke, shadeFinger, shadeSurfaceCurvature, tintPalm, tintSkinCrease }
