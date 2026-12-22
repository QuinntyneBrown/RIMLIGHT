// Match integration — aiming. See issues 089, 091, 094, 095, 096.

import { ballModes, courtDimensions, teamOf, teamSize } from '../catalog/rules.js'
import { clamp } from '../match/math.js'

function passTargets(app, state, athleteId) {
  const team = teamOf(athleteId);
  const ball = state.ball;
  const holderOrPasserId = ball.mode === ballModes.Held ? ball.owner : ball.mode === ballModes.Pass ? ball.from : -1;
  for (let index16 = team * teamSize, index17 = 0; index16 < (team + 1) * teamSize; index16++) {
    if (index16 !== athleteId) {
      app.mates[index17].x = state.athletes[index16].x;
      app.mates[index17++].z = state.athletes[index16].z;
    }
  }
  if (holderOrPasserId >= 0 && teamOf(holderOrPasserId) === team) {
    return null;
  }
  return app.mates;
}
function aimAtPlayer(app, camera, cursor) {
  const cameraPosition = camera.position;
  const {
    hit: rawFloorHit
  } = app;
  const rayX = rawFloorHit.x - cameraPosition.x;
  const rayZ = rawFloorHit.z - cameraPosition.z;
  const groundDistance = Math.hypot(rayX, rayZ) || 1;
  let aimPoint = cursor;
  let bestLateralDistance = .7;
  for (const mate of app.mates) {
    const dx = rawFloorHit.x - mate.x;
    const dz = rawFloorHit.z - mate.z;
    const ratio = (dx * rayX + dz * rayZ) / groundDistance;
    const ratio2 = Math.abs(dx * rayZ - dz * rayX) / groundDistance;
    if (ratio > -.5 && ratio * cameraPosition.y < 2.1 * groundDistance && ratio2 < bestLateralDistance) {
      bestLateralDistance = ratio2;
      aimPoint = mate;
    }
  }
  return aimPoint;
}
function projectToCourt(app, camera) {
  const cursor = app.input.cursor;
  if (!cursor.inside || (app.ndc.set(cursor.x / window.innerWidth * 2 - 1, 1 - cursor.y / window.innerHeight * 2), app.ray.setFromCamera(app.ndc, camera), !app.ray.ray.intersectPlane(app.floor, app.hit))) {
    return null;
  }
  app.cursorHit.x = clamp(app.hit.x, -courtDimensions.boundX, courtDimensions.boundX);
  app.cursorHit.z = clamp(app.hit.z, -courtDimensions.boundZ, courtDimensions.boundZ);
  return app.cursorHit;
}

export { aimAtPlayer, passTargets, projectToCourt }
