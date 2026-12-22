// Match integration — aiming. See issues 089, 091, 094, 095, 096.

import { ballModes, courtDimensions, teamOf, teamSize } from '../catalog/rules.js'
import { clamp } from '../match/math.js'

function passTargets(app, state, athleteId) {
  const value4 = teamOf(athleteId);
  const ball = state.ball;
  const value5 = ball.mode === ballModes.Held ? ball.owner : ball.mode === ballModes.Pass ? ball.from : -1;
  for (let index16 = value4 * teamSize, index17 = 0; index16 < (value4 + 1) * teamSize; index16++) {
    if (index16 !== athleteId) {
      app.mates[index17].x = state.athletes[index16].x;
      app.mates[index17++].z = state.athletes[index16].z;
    }
  }
  if (value5 >= 0 && teamOf(value5) === value4) {
    return null;
  }
  return app.mates;
}
function aimAtPlayer(app, camera, cursor) {
  const point = camera.position;
  const {
    hit
  } = app;
  const dx = hit.x - point.x;
  const dz = hit.z - point.z;
  const value4 = Math.hypot(dx, dz) || 1;
  let cursor2 = cursor;
  let result2 = .7;
  for (const mate of app.mates) {
    const dx2 = hit.x - mate.x;
    const dz2 = hit.z - mate.z;
    const ratio = (dx2 * dx + dz2 * dz) / value4;
    const ratio2 = Math.abs(dx2 * dz - dz2 * dx) / value4;
    if (ratio > -.5 && ratio * point.y < 2.1 * value4 && ratio2 < result2) {
      result2 = ratio2;
      cursor2 = mate;
    }
  }
  return cursor2;
}
function projectToCourt(app, camera) {
  const point = app.input.cursor;
  if (!point.inside || (app.ndc.set(point.x / window.innerWidth * 2 - 1, 1 - point.y / window.innerHeight * 2), app.ray.setFromCamera(app.ndc, camera), !app.ray.ray.intersectPlane(app.floor, app.hit))) {
    return null;
  }
  app.cursorHit.x = clamp(app.hit.x, -courtDimensions.boundX, courtDimensions.boundX);
  app.cursorHit.z = clamp(app.hit.z, -courtDimensions.boundZ, courtDimensions.boundZ);
  return app.cursorHit;
}

export { aimAtPlayer, passTargets, projectToCourt }
