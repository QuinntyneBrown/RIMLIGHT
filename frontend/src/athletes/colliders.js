// Register chest, waist and limb contacts with the attachment solver. See issues 078.

import { torsoLevel } from './fabric.js'
import { TorsoCollisionShell } from './dynamics.js'
import { athleteBoneIndex } from './skeleton.js'
import { mixBodyValue } from './fields.js'

// Register the clothed torso shells, head and upper-body spheres, front-facing hem planes and tapered thigh colliders before the first motion update.
function registerAthleteColliders(outfit, head, garmentFit) {
  const {
    b: body,
    springs: motion,
    trunk: torsoSurface
  } = outfit;
  const height = body.h;
  const bodyY = body.y;
  const dimensions = body.d;
  const chestRows = 20;
  const chestStart = torsoLevel(.62);
  const addTorsoSphere = (x, y, z) => motion.ball(x, y, Math.max(.01, -body.torso(y[0], y[1], y[2])) + z);
  motion.chest(new TorsoCollisionShell(athleteBoneIndex.chest, chestRows, 32, (x, y, z) => {
    const value = mixBodyValue(chestStart, .9, x / chestRows);
    torsoSurface.ray(value, y, z);
    if (x % chestRows) {
      return Math.max(torsoSurface.r(value, y), garmentFit.over(value, y));
    }
    return 0;
  }));
  motion.ball(athleteBoneIndex.head, [0, head.oy + 13.6 * head.sc, -1.2 * head.sc], 7.6 * head.sc);
  motion.ball(athleteBoneIndex.head, [0, head.oy + 4.8 * head.sc, 1.4 * head.sc], 5.6 * head.sc);
  addTorsoSphere(athleteBoneIndex.neck, [0, bodyY(.845), 0], 0);
  for (const item of [1, -1]) {
    motion.ball(item > 0 ? athleteBoneIndex.armL : athleteBoneIndex.armR, [item * dimensions.shoulderHalf, dimensions.shoulderY - .008 * height, 0], .03 * height);
  }
  addTorsoSphere(athleteBoneIndex.spine, [0, bodyY(.61), 0], garmentFit.coat);
  for (const [item2, item3, item4] of [[athleteBoneIndex.hips, .43, .56], [athleteBoneIndex.spine, .53, .68]]) {
    motion.trunk(new TorsoCollisionShell(item2, 7, 24, (x, y, z) => {
      const value = mixBodyValue(torsoLevel(item3), torsoLevel(item4), x / 7);
      torsoSurface.ray(value, y, z);
      return Math.max(torsoSurface.r(value, y), garmentFit.over(value, y));
    }));
  }
  const torsoRay = new Float64Array(6);
  const hemSampleLevel = torsoLevel(.59);
  outfit.hem?.angles.forEach((first, second) => {
    if (Math.cos(first) < 0) {
      return;
    }
    torsoSurface.ray(hemSampleLevel, first, torsoRay);
    const maxValue = Math.max(torsoSurface.r(hemSampleLevel, first), garmentFit.over(hemSampleLevel, first));
    motion.front(outfit.hem.bones[second], [torsoRay[0] + torsoRay[3] * maxValue, torsoRay[1] + torsoRay[4] * maxValue, torsoRay[2] + torsoRay[5] * maxValue], [Math.sin(first), 0, Math.cos(first)]);
  });
  const thighRadiusAt = (first, second) => {
    let result = .03 * height;
    for (let index = 0; index < 8; index++) {
      result -= body.leg(0, -first, result) * .9;
    }
    return Math.max(result + second * height, outfit.front(first) + .003 * height);
  };
  const hipRadius = thighRadiusAt(dimensions.thigh * .2, .01);
  const kneeRadius = thighRadiusAt(dimensions.thigh * .9, .012);
  const widthScale = outfit.aside(dimensions.thigh * .55);
  motion.thigh(athleteBoneIndex.thighL, athleteBoneIndex.shinL, hipRadius, kneeRadius, widthScale);
  motion.thigh(athleteBoneIndex.thighR, athleteBoneIndex.shinR, hipRadius, kneeRadius, widthScale);
}

export { registerAthleteColliders }
