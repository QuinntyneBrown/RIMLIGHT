// Ball and surface contact math. See issues 024.

import { ballRadius, courtDimensions, gravityMetersPerSecondSquared } from '../../catalog/rules.js'
import { tuningArm, tuningBounce } from '../attributes.js'

// Allocate a contact record for five peak impact speeds in m/s and the hoop side (−1 or +1, initially 0).
const createContacts = () => ({
  floor: 0,
  rim: 0,
  board: 0,
  fence: 0,
  net: 0,
  hoop: 0
});
// Clear every speed and the hoop side in place before the next live or predicted physics step.
function clearContacts(contacts) {
  contacts.floor = contacts.rim = contacts.board = contacts.fence = contacts.net = contacts.hoop = 0;
}
const ballGravity = gravityMetersPerSecondSquared;
const rimContactRadius = ballRadius + courtDimensions.rimTube;
const courtLimitX = courtDimensions.boundX - ballRadius;
const courtLimitZ = courtDimensions.boundZ - ballRadius;
const boardBackX = courtDimensions.boardX + courtDimensions.boardThickness;
const collisionStep = .03;
const maximumCollisionSteps = 40;
const maxContactIterations = 5;
const penetration = {
  deep: 0,
  nx: 0,
  ny: 0,
  nz: 0,
  kind: 0
};
const rimSurface = 1;
const backboardSurface = 2;
const supportSurface = 3;
function keepDeepestContact(depth, nx, ny, nz, kind) {
  if (depth > penetration.deep) {
    penetration.deep = depth;
    penetration.nx = nx;
    penetration.ny = ny;
    penetration.nz = nz;
    penetration.kind = kind;
  }
}
// Test the rim tube, backboard box and rear support in order and report overlap, keeping the deepest penetration and its world normal in shared scratch space with earlier surfaces winning ties.
function findHoopContact(x, y, z, end) {
  penetration.deep = 0;
  const along = x * end;
  const dx = along - courtDimensions.hoopX;
  const dy = y - courtDimensions.rimY;
  if (dy < rimContactRadius && dy > -rimContactRadius) {
    const magnitude = Math.sqrt(dx * dx + z * z);
    const value = magnitude - courtDimensions.rimR;
    if (magnitude > 1e-6 && value < rimContactRadius && value > -rimContactRadius) {
      const magnitude2 = Math.sqrt(value * value + dy * dy);
      if (magnitude2 < rimContactRadius && magnitude2 > 1e-9) {
        keepDeepestContact(rimContactRadius - magnitude2, value / magnitude2 * dx * end / magnitude, dy / magnitude2, value / magnitude2 * z / magnitude, rimSurface);
      }
    }
  }
  if (along > courtDimensions.boardX - ballRadius && along < boardBackX + ballRadius) {
    const value2 = along < courtDimensions.boardX ? courtDimensions.boardX : along > boardBackX ? boardBackX : along;
    const value3 = y < courtDimensions.boardY0 ? courtDimensions.boardY0 : y > courtDimensions.boardY1 ? courtDimensions.boardY1 : y;
    const value4 = z < -courtDimensions.boardHalfW ? -courtDimensions.boardHalfW : z > courtDimensions.boardHalfW ? courtDimensions.boardHalfW : z;
    const value5 = along - value2;
    const value6 = y - value3;
    const value7 = z - value4;
    const magnitude3 = Math.sqrt(value5 * value5 + value6 * value6 + value7 * value7);
    if (magnitude3 < 1e-9) {
      const matches = along - courtDimensions.boardX < boardBackX - along;
      keepDeepestContact(ballRadius + courtDimensions.boardThickness * .5, matches ? -end : end, 0, 0, backboardSurface);
    } else {
      if (magnitude3 < ballRadius) {
        keepDeepestContact(ballRadius - magnitude3, value5 / magnitude3 * end, value6 / magnitude3, value7 / magnitude3, backboardSurface);
      }
    }
  }
  if (along > boardBackX) {
    const value8 = y - tuningArm.y;
    const magnitude4 = Math.sqrt(value8 * value8 + z * z);
    if (magnitude4 < tuningArm.r + ballRadius && magnitude4 > 1e-9) {
      keepDeepestContact(tuningArm.r + ballRadius - magnitude4, 0, value8 / magnitude4, z / magnitude4, supportSurface);
    }
  }
  return penetration.deep > 0;
}
// For inward motion, apply tangential grip and normal restitution (zero below 0.28 m/s), cap upward speed at 9.5 m/s and track peak incoming normal speed for the rim, board or steel support (counted as fence).
function reflectContact(ball, contacts, end) {
  const normalSpeed = ball.vx * penetration.nx + ball.vy * penetration.ny + ball.vz * penetration.nz;
  if (normalSpeed >= 0) {
    return;
  }
  const restitution = -normalSpeed < tuningBounce.dead ? 0 : penetration.kind === rimSurface ? tuningBounce.rim : penetration.kind === backboardSurface ? tuningBounce.board : tuningBounce.steel;
  const tangentialRetention = penetration.kind === rimSurface ? tuningBounce.rimGrip : tuningBounce.boardGrip;
  const normalVx = penetration.nx * normalSpeed;
  const normalVy = penetration.ny * normalSpeed;
  const normalVz = penetration.nz * normalSpeed;
  ball.vx = (ball.vx - normalVx) * tangentialRetention - normalVx * restitution;
  ball.vy = (ball.vy - normalVy) * tangentialRetention - normalVy * restitution;
  ball.vz = (ball.vz - normalVz) * tangentialRetention - normalVz * restitution;
  if (ball.vy > tuningBounce.up) {
    ball.vy = tuningBounce.up;
  }
  contacts.hoop = end;
  if (penetration.kind === rimSurface) {
    if (-normalSpeed > contacts.rim) {
      contacts.rim = -normalSpeed;
    }
  } else {
    if (penetration.kind === backboardSurface) {
      if (-normalSpeed > contacts.board) {
        contacts.board = -normalSpeed;
      }
    } else {
      if (-normalSpeed > contacts.fence) {
        contacts.fence = -normalSpeed;
      }
    }
  }
}
// Use up to 40 substeps with floor, X fence then Z fence priority on ties, limiting steps near the hoop to 0.03 m of travel and bisecting overlaps six times before impact response or up to five push-outs.
function integrateBall(ball, dt, bounce, contacts) {
  let remaining = dt;
  for (let index = 0; index < maximumCollisionSteps && remaining > 1e-7; index++) {
    if (ball.y <= ballRadius && ball.vy === 0) {
      rollOnFloor(ball, remaining, contacts);
      return;
    }
    let remaining2 = remaining;
    let result = 0;
    const value = ball.y - ballRadius;
    const value2 = value <= 0 && ball.vy < 0 ? 0 : (ball.vy + Math.sqrt(ball.vy * ball.vy + 2 * ballGravity * (value > 0 ? value : 0))) / ballGravity;
    if (value2 < remaining2) {
      remaining2 = value2;
      result = 1;
    }
    if (ball.vx !== 0) {
      const ratio = ((ball.vx > 0 ? courtLimitX : -courtLimitX) - ball.x) / ball.vx;
      if (ratio < remaining2) {
        remaining2 = ratio > 0 ? ratio : 0;
        result = 2;
      }
    }
    if (ball.vz !== 0) {
      const ratio2 = ((ball.vz > 0 ? courtLimitZ : -courtLimitZ) - ball.z) / ball.vz;
      if (ratio2 < remaining2) {
        remaining2 = ratio2 > 0 ? ratio2 : 0;
        result = 3;
      }
    }
    const value3 = ball.x < 0 ? -1 : 1;
    const value4 = ball.x * value3;
    const value5 = remaining2 * (Math.abs(ball.vx) + Math.abs(ball.vz)) + .6;
    if (value4 > courtDimensions.hoopX - value5 && Math.abs(ball.z) < courtDimensions.boardHalfW + value5) {
      const value6 = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy + ball.vz * ball.vz) + ballGravity * remaining2;
      const ratio3 = collisionStep / (value6 > .5 ? value6 : .5);
      if (ratio3 < remaining2) {
        remaining2 = ratio3;
        result = 0;
      }
      const value7 = ball.x + ball.vx * remaining2;
      const value8 = ball.y + (ball.vy - .5 * ballGravity * remaining2) * remaining2;
      const value9 = ball.z + ball.vz * remaining2;
      if (findHoopContact(value7, value8, value9, value3)) {
        let result2 = 0;
        let remaining22 = remaining2;
        for (let index2 = 0; index2 < 6; index2++) {
          const value10 = (result2 + remaining22) * .5;
          if (findHoopContact(ball.x + ball.vx * value10, ball.y + (ball.vy - .5 * ballGravity * value10) * value10, ball.z + ball.vz * value10, value3)) {
            remaining22 = value10;
          } else {
            result2 = value10;
          }
        }
        if (result2 > 1e-6) {
          crossRimPlane(ball, result2, contacts, value3);
          findHoopContact(ball.x + ball.vx * (remaining22 - result2), ball.y + ball.vy * (remaining22 - result2), ball.z + ball.vz * (remaining22 - result2), value3);
          reflectContact(ball, contacts, value3);
          remaining -= result2;
        } else {
          crossRimPlane(ball, remaining2, contacts, value3);
          for (let index3 = 0; index3 < maxContactIterations && findHoopContact(ball.x, ball.y, ball.z, value3); index3++) {
            reflectContact(ball, contacts, value3);
            ball.x += penetration.nx * penetration.deep;
            ball.y += penetration.ny * penetration.deep;
            ball.z += penetration.nz * penetration.deep;
          }
          remaining -= remaining2;
        }
        continue;
      }
      crossRimPlane(ball, remaining2, contacts, value3);
    } else {
      integrateFreeFlight(ball, remaining2);
    }
    remaining -= remaining2;
    if (result === 1) {
      const value11 = -ball.vy;
      ball.y = ballRadius;
      const value12 = value11 * bounceFloor(value11, bounce);
      if (value11 > contacts.floor) {
        contacts.floor = value11;
      }
      ball.vy = value12 < tuningBounce.settle ? 0 : value12;
      ball.vx *= tuningBounce.floorGrip;
      ball.vz *= tuningBounce.floorGrip;
    } else {
      if (result === 2) {
        if (Math.abs(ball.vx) > contacts.fence) {
          contacts.fence = Math.abs(ball.vx);
        }
        ball.x = ball.vx > 0 ? courtLimitX : -courtLimitX;
        ball.vx *= -tuningBounce.fence;
        ball.vz *= tuningBounce.fenceGrip;
      } else {
        if (result === 3) {
          if (Math.abs(ball.vz) > contacts.fence) {
            contacts.fence = Math.abs(ball.vz);
          }
          ball.z = ball.vz > 0 ? courtLimitZ : -courtLimitZ;
          ball.vz *= -tuningBounce.fence;
          ball.vx *= tuningBounce.fenceGrip;
        }
      }
    }
  }
}
// Interpolate from 0.60 at rest to min(0.88, 0.76 × court bounce) at 3 m/s and use that capped coefficient for faster impacts.
function bounceFloor(speed, multiplier) {
  const restitution = Math.min(tuningBounce.floorMax, tuningBounce.floor * multiplier);
  if (speed >= tuningBounce.floorFull) {
    return restitution;
  }
  return tuningBounce.floorSlow + (restitution - tuningBounce.floorSlow) * speed / tuningBounce.floorFull;
}
// Advance X and Z at constant velocity and Y under 9.81 m/s² downward acceleration using the initial vertical velocity before updating it.
function integrateFreeFlight(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += (ball.vy - .5 * ballGravity * dt) * dt;
  ball.z += ball.vz * dt;
  ball.vy -= ballGravity * dt;
}
// After integrating across rim height, check the endpoint against the hoop radius, reflecting upward entries from 1 mm below the rim and recording downward net speed and hoop side for the caller.
function crossRimPlane(ball, dt, contacts, end) {
  const startY = ball.y;
  integrateFreeFlight(ball, dt);
  if (startY > courtDimensions.rimY == ball.y > courtDimensions.rimY) {
    return;
  }
  const dx = ball.x * end - courtDimensions.hoopX;
  if (!(dx * dx + ball.z * ball.z > courtDimensions.rimR * courtDimensions.rimR)) {
    if (ball.vy > 0) {
      ball.y = courtDimensions.rimY - .001;
      ball.vy *= -tuningBounce.netBelow;
    } else {
      contacts.net = Math.max(contacts.net, -ball.vy);
      contacts.hoop = end;
    }
  }
}
// Keep the center one radius above the floor, reduce horizontal speed by 1.25 m/s per second before moving, then clamp and reflect each crossed fence axis independently.
function rollOnFloor(ball, dt, contacts) {
  ball.y = ballRadius;
  const horizontalSpeed2 = Math.sqrt(ball.vx * ball.vx + ball.vz * ball.vz);
  if (horizontalSpeed2 < .001) {
    ball.vx = ball.vz = 0;
    return;
  }
  const speedRatio = Math.max(0, horizontalSpeed2 - tuningBounce.roll * dt) / horizontalSpeed2;
  ball.vx *= speedRatio;
  ball.vz *= speedRatio;
  ball.x += ball.vx * dt;
  ball.z += ball.vz * dt;
  if (Math.abs(ball.x) > courtLimitX) {
    contacts.fence = Math.max(contacts.fence, Math.abs(ball.vx));
    ball.x = ball.x > 0 ? courtLimitX : -courtLimitX;
    ball.vx *= -tuningBounce.fence;
  }
  if (Math.abs(ball.z) > courtLimitZ) {
    contacts.fence = Math.max(contacts.fence, Math.abs(ball.vz));
    ball.z = ball.z > 0 ? courtLimitZ : -courtLimitZ;
    ball.vz *= -tuningBounce.fence;
  }
}
const createShotPrediction = () => ({
  good: false,
  first: 0,
  touches: 0,
  t: 0,
  x: 0,
  y: 0,
  z: 0
});
const predictionBall = {
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0
};
const predictionContacts = createContacts();
const predictionTimeStep = 1 / 60;
// Trace a copy at 60 Hz until net contact, descent more than 0.3 m below the rim or timeout, counting rim or board contact ticks (first 1 for rim, 2 for board alone) and marking good only at the target hoop.
function traceShot(ball, end, bounce, seconds, prediction) {
  const probe = predictionBall;
  for (probe.x = ball.x, probe.y = ball.y, probe.z = ball.z, probe.vx = ball.vx, probe.vy = ball.vy, probe.vz = ball.vz, prediction.good = false, prediction.first = 0, prediction.touches = 0, prediction.t = 0; prediction.t < seconds;) {
    clearContacts(predictionContacts);
    integrateBall(probe, predictionTimeStep, bounce, predictionContacts);
    prediction.t += predictionTimeStep;
    if (predictionContacts.rim > 0 || predictionContacts.board > 0) {
      if (prediction.first === 0) {
        prediction.first = predictionContacts.board > 0 && predictionContacts.rim === 0 ? 2 : 1;
      }
      prediction.touches++;
    }
    if (predictionContacts.net > 0) {
      prediction.good = predictionContacts.hoop === end;
      break;
    }
    if (probe.y < courtDimensions.rimY - .3 && probe.vy < 0) {
      break;
    }
  }
  prediction.x = probe.x;
  prediction.y = probe.y;
  prediction.z = probe.z;
  return prediction;
}

export { clearContacts, createContacts, createShotPrediction, integrateBall, traceShot }
