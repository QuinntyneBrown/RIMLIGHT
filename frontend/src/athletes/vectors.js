// Three-dimensional points, path distances and angular sampling. See issues 073.

import { clampBodyValue, mixBodyValue, smoothBodyStep } from './fields.js'

const normalizePoint = vector => {
  const scale = 1 / (Math.hypot(vector[0], vector[1], vector[2]) || 1);
  return [vector[0] * scale, vector[1] * scale, vector[2] * scale];
};
const crossPoints = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const polylineLength = points => {
  let length = 0;
  for (let index = 1; index < points.length; index++) {
    length += pointDistance(points[index], points[index - 1]);
  }
  return length;
};
const pointDistance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const addScaledPoint = (point, vector, scale = 1) => [point[0] + vector[0] * scale, point[1] + vector[1] * scale, point[2] + vector[2] * scale];
const mixPoints = (from, to, amount) => [mixBodyValue(from[0], to[0], amount), mixBodyValue(from[1], to[1], amount), mixBodyValue(from[2], to[2], amount)];
function strandSampleFractions(points, segments) {
  const edges = points.length - 1;
  const length = polylineLength(points);
  const weights = [0];
  const direction = value4 => normalizePoint(addScaledPoint(points[clampBodyValue(value4 + 1, 1, edges)], points[clampBodyValue(value4, 0, edges - 1)], -1));
  for (let index = 0; index < edges; index++) {
    const value = direction(index - 1);
    const value2 = direction(index);
    const value3 = direction(index + 1);
    const apply = (first, second) => Math.acos(clampBodyValue(first[0] * second[0] + first[1] * second[1] + first[2] * second[2], -1, 1));
    weights.push(weights[index] + pointDistance(points[index], points[index + 1]) / length + .3 * (apply(value, value2) + apply(value2, value3)) + .7 * smoothBodyStep(.55, 1, (index + 1) / edges) / edges);
  }
  let edge = 0;
  return Array.from({
    length: segments + 1
  }, (first, second) => {
    const ratio = weights[edges] * second / segments;
    for (; edge < edges - 1 && weights[edge + 1] < ratio;) {
      edge++;
    }
    return clampBodyValue((edge + (ratio - weights[edge]) / (weights[edge + 1] - weights[edge])) / edges, 0, 1);
  });
}
function angleAroundAxis(start, end) {
  const axis = normalizePoint([end[0] - start[0], end[1] - start[1], end[2] - start[2]]);
  const tangent = normalizePoint(Math.abs(axis[0]) < .9 ? crossPoints(axis, [1, 0, 0]) : crossPoints(axis, [0, 1, 0]));
  const bitangent = crossPoints(axis, tangent);
  return (x, y, z) => {
    const value = x - start[0];
    const value2 = y - start[1];
    const value3 = z - start[2];
    return Math.atan2(value * tangent[0] + value2 * tangent[1] + value3 * tangent[2], value * bitangent[0] + value2 * bitangent[1] + value3 * bitangent[2]);
  };
}

export { addScaledPoint, angleAroundAxis, crossPoints, mixPoints, normalizePoint, pointDistance, polylineLength, strandSampleFractions }
