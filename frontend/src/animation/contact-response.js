// Speed, gait, foot targets and movement styles. See issues 066.

import { tuningBody, tuningBy } from '../match/attributes.js'
import { dampingFactor, elbowBend, followAxis, followPoint, headPitch, headRoll, hipX, hipY, hipZ, leftArm, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, rightArm, rotateLocalX, rotateLocalY, rotateLocalZ, rotateVector, shoulderPitch, shoulderSpread, shoulderTwist, smoothMax, spinePitch, spineRoll, spineYaw, toDegrees, toRadians, writeQuaternion } from '../motion/decoder.js'
import { athleteActions } from '../catalog/rules.js'

const hipContactSpring = [24, 1.6, 30];
const chestContactSpring = [24, 2.6, 44];
const headContactSpring = [18, 1.6, 26];
const handContactSpring = [55, 4, 220];
const maxBodyDisplacement = .2;
const maxHandDisplacement = .13;
const contactPadding = .02;
const minImpactSpeed = 1.6;
const fullImpactSpeed = 4;
const impactFadeStart = .1;
const impactFadeEnd = .3;
const contactResetSeconds = .25;
const headLagSeconds = .04;
const contactLookaheadSeconds = .045;
// Use the two nearest bodies to resolve overlap and impact lean, shift one stance target for up to 0.6 seconds after a strong hit and keep hands and ball clear of neighboring torsos and heads.
class BodyContactResponse {
  constructor(solver, definition) {
    this.sol = solver;
    this.def = definition;
    const {
      bulk,
      height
    } = definition.body;
    const dimensions = solver.d;
    this.girth = (.062 + .034 * bulk) * height;
    this.skull = dimensions.headH * .42;
    this.radius = tuningBy(tuningBody.radius, motionUnit(bulk));
    this.mass = tuningBy(tuningBody.mass, motionUnit(bulk)) * (height / 1.9) * (1 + tuningBody.power * definition.stats.power / 99);
    this.bend = .2 * (dimensions.spine + dimensions.chest + dimensions.neck) + .8 * (.42 * (dimensions.chest + dimensions.neck) + .58 * dimensions.neck);
  }
  trunk = new Float64Array(9);
  drawn = new Float64Array(9);
  girth;
  skull;
  mass;
  room = 0;
  yields = 1;
  near = false;
  alone = 9;
  into = 0;
  radius;
  bend;
  p = new Float64Array(9);
  v = new Float64Array(9);
  was = new Float64Array(9);
  to = new Float64Array(9);
  w = new Float64Array(5);
  wv = new Float64Array(5);
  rush = new Float64Array(24);
  apart = new Float64Array(6).fill(9);
  age = 9;
  hard = 0;
  run = 0;
  ax = 0;
  az = 1;
  side = 0;
  who = -1;
  crowd = null;
  x = 0;
  y = 0;
  z = 0;
  sn = 0;
  cs = 1;
  faces = new Float64Array(4);
  comes = new Float64Array(6);
  line = new Float64Array(18);
  last = new Float64Array(6);
  lastV = new Float64Array(6);
  lastWas = new Float64Array(6);
  o = new Float64Array(8);
  q = new Float64Array(8);
  reset() {
    for (const item28 of [this.p, this.v, this.was, this.w, this.wv, this.rush]) {
      item28.fill(0);
    }
    for (const item29 of [this.last, this.lastV, this.lastWas]) {
      item29.fill(0);
    }
    this.apart.fill(9);
    this.age = this.alone = 9;
    this.into = 0;
  }
  clear(x, y, z, w) {
    this.sol.clear(x, y, z, w);
  }
  step(pose, athlete, context, deltaSeconds, fresh, handWeights) {
    const {
      to: targets,
      p: offsets,
      v: velocities,
      was: previousTargets,
      w: weights,
      wv: weightRates,
      sol: solver
    } = this;
    const crowd = this.crowd = context.crowd ?? null;
    if (!crowd || (this.near = false, crowd.bodies[athlete.id] = this, this.alone = crowd.near[0].id < 0 ? this.alone + deltaSeconds : 0, this.alone > 1)) {
      return;
    }
    this.stand(pose);
    this.x = athlete.x;
    this.y = athlete.y;
    this.z = athlete.z;
    this.sn = Math.sin(athlete.yaw);
    this.cs = Math.cos(athlete.yaw);
    this.room = this.radius + (athlete.stance ? tuningBody.stanceWide : 0);
    const {
      act: action
    } = athlete;
    const yieldTarget = action === athleteActions.Knocked || action === athleteActions.Ankles || action === athleteActions.Dive || action === athleteActions.Dunk || action === athleteActions.Oop || action === athleteActions.Layup ? 0 : 1 - motionSmoothstep(.04, .3, athlete.y);
    this.yields += (yieldTarget - this.yields) * (fresh ? 1 : dampingFactor(16, deltaSeconds));
    targets.fill(0);
    let twistDegrees = 0;
    this.age += deltaSeconds;
    const velocityDecay = Math.exp(-6 * deltaSeconds);
    for (let index16 = 0; index16 < 6; index16++) {
      this.apart[index16] += deltaSeconds;
    }
    for (let index17 = 0; index17 < 24; index17++) {
      this.rush[index17] *= velocityDecay;
    }
    for (let index18 = 0; index18 < 2; index18++) {
      const record = crowd.near[index18];
      const value4 = record.id < 0 ? null : crowd.bodies[record.id];
      if (value4) {
        this.faces[index18 * 2] = Math.sin(record.yaw);
        this.faces[index18 * 2 + 1] = Math.cos(record.yaw);
        twistDegrees += this.lean(record, value4, index18);
        this.meet(athlete, record, value4);
        this.expect(athlete, record, value4, index18);
      }
    }
    const impact = this.hard * (1 - motionSmoothstep(impactFadeStart, impactFadeEnd, this.age)) * this.yields;
    const approachShare = this.run;
    const passiveShare = 1 - approachShare;
    this.into = approachShare * this.hard * (1 - motionSmoothstep(.12, .4, this.age));
    if (impact > 0) {
      const {
        ax,
        az,
        side
      } = this;
      const value5 = impact * (.1 * passiveShare + .06 * approachShare);
      const value6 = impact * (.27 * passiveShare - .02 * approachShare);
      const value7 = this.hard * (1 - motionSmoothstep(impactFadeStart, impactFadeEnd, this.age - headLagSeconds)) * motionSmoothstep(0, headLagSeconds, this.age) * this.yields * (.08 * passiveShare - .03 * approachShare);
      targets[0] += ax * value5;
      targets[2] += az * value5;
      targets[3] += ax * value6;
      targets[5] += az * value6;
      targets[6] += ax * value7;
      targets[8] += az * value7;
      twistDegrees += impact * side * (18 * passiveShare - 26 * approachShare);
    }
    const sideWeight = motionUnit(.5 + 2 * this.side);
    const passiveImpact = impact * passiveShare;
    const activeImpact = impact * approachShare;
    for (let index19 = 0; index19 < 2; index19++) {
      const value8 = motionSmoothstep(.1, .5, index19 ? 1 - sideWeight : sideWeight) * (1 - handWeights[index19]);
      this.ease(1 + index19, passiveImpact * value8, deltaSeconds, fresh);
      this.ease(3 + index19, activeImpact * value8, deltaSeconds, fresh);
    }
    if (fresh) {
      offsets.set(targets);
      previousTargets.set(targets);
      velocities.fill(0);
      weights[0] = twistDegrees;
      weightRates[0] = 0;
    } else {
      if (deltaSeconds > 1e-4) {
        followPoint(offsets, velocities, previousTargets, 0, targets[0], 0, targets[2], ...hipContactSpring, deltaSeconds);
        followPoint(offsets, velocities, previousTargets, 3, targets[3], 0, targets[5], ...chestContactSpring, deltaSeconds);
        followPoint(offsets, velocities, previousTargets, 6, targets[6], 0, targets[8], ...headContactSpring, deltaSeconds);
        followAxis(weights, weightRates, 0, twistDegrees, 0, 24, 330, 3600, deltaSeconds);
      }
    }
    this.pose(pose, solver.unit);
  }
  stagger(input) {
    if (this.age > .6 || this.alone > 1) {
      return;
    }
    const distance = .22 * motionSmoothstep(.4, .85, this.hard * (1 - this.run)) * this.yields * (1 - motionSmoothstep(.4, .6, this.age));
    if (distance < .01) {
      return;
    }
    const localX = this.ax * this.cs - this.az * this.sn;
    const localZ = this.ax * this.sn + this.az * this.cs;
    const footIndex = (input.nx[0] - input.nx[1]) * localX + (input.nz[0] - input.nz[1]) * localZ > 0 ? 0 : 1;
    input.nx[footIndex] += localX * distance;
    input.nz[footIndex] += localZ * distance;
  }
  ease(channel, target, deltaSeconds, fresh) {
    if (fresh) {
      this.w[channel] = target;
      this.wv[channel] = 0;
    } else {
      if (deltaSeconds > 1e-4) {
        followAxis(this.w, this.wv, channel, target, 0, 26, 11, 120, deltaSeconds);
      }
    }
  }
  stand(pose) {
    const {
      trunk,
      q: rotation,
      o: offset,
      sol: solver
    } = this;
    const {
      d: dimensions
    } = solver;
    writeQuaternion(rotation, 0, 0, 0, 0, 1);
    rotateLocalY(rotation, 0, pose[pelvisYaw] * toRadians);
    rotateLocalX(rotation, 0, pose[pelvisPitch] * toRadians);
    rotateLocalZ(rotation, 0, -pose[pelvisRoll] * toRadians);
    trunk[0] = pose[hipX] * solver.unit;
    trunk[1] = dimensions.hipsY + pose[hipY] * solver.rise;
    trunk[2] = pose[hipZ] * solver.unit;
    rotateVector(offset, 0, rotation, 0, 0, dimensions.spine, 0);
    let result2 = trunk[0] + offset[0];
    let result3 = trunk[1] + offset[1];
    let result4 = trunk[2] + offset[2];
    rotateLocalY(rotation, 0, pose[spineYaw] * .42 * toRadians);
    rotateLocalX(rotation, 0, pose[spinePitch] * .42 * toRadians);
    rotateLocalZ(rotation, 0, -pose[spineRoll] * .42 * toRadians);
    rotateVector(offset, 0, rotation, 0, 0, dimensions.chest, 0);
    result2 += offset[0];
    result3 += offset[1];
    result4 += offset[2];
    rotateLocalY(rotation, 0, pose[spineYaw] * .58 * toRadians);
    rotateLocalX(rotation, 0, pose[spinePitch] * .58 * toRadians);
    rotateLocalZ(rotation, 0, -pose[spineRoll] * .58 * toRadians);
    rotateVector(offset, 0, rotation, 0, 0, dimensions.neck, 0);
    trunk[3] = result2 + offset[0];
    trunk[4] = result3 + offset[1];
    trunk[5] = result4 + offset[2];
    for (let index16 = 0; index16 < 3; index16++) {
      trunk[6 + index16] = trunk[3 + index16] + this.drawn[6 + index16] - this.drawn[3 + index16];
    }
  }
  lean(neighbor, otherBody, neighborIndex) {
    const yieldShare = this.yields * otherBody.mass / (this.yields * otherBody.mass + otherBody.yields * this.mass + 1e-6);
    if (yieldShare <= 0 || neighbor.dist > 1.4 || Math.abs(neighbor.y - this.y) > 1.3) {
      return 0;
    }
    const {
      trunk,
      to: targets,
      sn: sinYaw,
      cs: cosYaw,
      faces: facings
    } = this;
    const otherTrunk = otherBody.trunk;
    const facing = facings[neighborIndex * 2];
    const facing2 = facings[neighborIndex * 2 + 1];
    const dx = neighbor.x - this.x;
    const dy = neighbor.y - this.y;
    const dz = neighbor.z - this.z;
    const value4 = dx + otherTrunk[0] * facing2 + otherTrunk[2] * facing;
    const value5 = dy + otherTrunk[1];
    const value6 = dz - otherTrunk[0] * facing + otherTrunk[2] * facing2;
    const value7 = dx + otherTrunk[3] * facing2 + otherTrunk[5] * facing - value4;
    const value8 = dy + otherTrunk[4] - value5;
    const value9 = dz - otherTrunk[3] * facing + otherTrunk[5] * facing2 - value6;
    const value10 = dx + otherTrunk[6] * facing2 + otherTrunk[8] * facing;
    const value11 = dy + otherTrunk[7];
    const value12 = dz - otherTrunk[6] * facing + otherTrunk[8] * facing2;
    const ratio = 1 / (value7 * value7 + value8 * value8 + value9 * value9 || 1);
    const ratio2 = 1 / (Math.sqrt(dx * dx + dz * dz) || 1);
    let result2 = 0;
    for (let index16 = 0; index16 < 4; index16++) {
      const value13 = index16 * 3;
      const value14 = index16 === 1 ? .5 : 0;
      const value15 = value14 ? (trunk[0] + trunk[3]) * value14 : trunk[index16 < 1 ? 0 : value13 - 3];
      const value16 = value14 ? (trunk[1] + trunk[4]) * value14 : trunk[index16 < 1 ? 1 : value13 - 2];
      const value17 = value14 ? (trunk[2] + trunk[5]) * value14 : trunk[index16 < 1 ? 2 : value13 - 1];
      const value18 = value15 * cosYaw + value17 * sinYaw;
      const value19 = value17 * cosYaw - value15 * sinYaw;
      const value20 = index16 === 3 ? this.skull : this.girth;
      const value21 = motionUnit(((value18 - value4) * value7 + (value16 - value5) * value8 + (value19 - value6) * value9) * ratio);
      for (let index17 = 0; index17 < 2; index17++) {
        const value22 = value18 - (index17 ? value10 : value4 + value7 * value21) - dx * ratio2 * .02;
        const value23 = value16 - (index17 ? value11 : value5 + value8 * value21);
        const value24 = value19 - (index17 ? value12 : value6 + value9 * value21) - dz * ratio2 * .02;
        const value25 = value20 + (index17 ? otherBody.skull : otherBody.girth) + contactPadding;
        if (value22 * value22 + value24 * value24 + value23 * value23 >= value25 * value25) {
          continue;
        }
        const value26 = Math.sqrt(value22 * value22 + value24 * value24) || 1e-4;
        const value27 = (Math.sqrt(value25 * value25 - value23 * value23) - value26) * yieldShare;
        const value28 = value22 / value26 * value27;
        const value29 = value24 / value26 * value27;
        const value30 = index16 === 0 ? 1 : index16 === 1 ? .7 : .35;
        const value31 = index16 === 0 ? .7 : 1;
        if (value27 * value30 > Math.hypot(targets[0], targets[2])) {
          targets[0] = value28 * value30;
          targets[2] = value29 * value30;
        }
        if (value27 * value31 > Math.hypot(targets[3], targets[5])) {
          targets[3] = value28 * value31;
          targets[5] = value29 * value31;
        }
        if (index16) {
          result2 = Math.max(result2, motionSmoothstep(0, .08, value27 / yieldShare));
        }
      }
    }
    return result2 * 14 * this.beside(-dx * ratio2, -dz * ratio2);
  }
  beside(directionX, directionZ) {
    return -(directionX * this.cs - directionZ * this.sn);
  }
  meet(athlete, neighbor, otherBody) {
    const trunk = this.trunk;
    const otherTrunk = otherBody.trunk;
    const {
      sn,
      cs
    } = this;
    const neighborId = neighbor.id;
    const sine = Math.sin(neighbor.yaw);
    const cosine = Math.cos(neighbor.yaw);
    const ratio = (trunk[0] + trunk[3]) / 2;
    const ratio2 = (trunk[2] + trunk[5]) / 2;
    const ratio3 = (otherTrunk[0] + otherTrunk[3]) / 2;
    const ratio4 = (otherTrunk[2] + otherTrunk[5]) / 2;
    let normalX = athlete.x + ratio * cs + ratio2 * sn - neighbor.x - ratio3 * cosine - ratio4 * sine;
    let normalZ = athlete.z + ratio2 * cs - ratio * sn - neighbor.z - ratio4 * cosine + ratio3 * sine;
    const separation = Math.sqrt(normalX * normalX + normalZ * normalZ) || 1;
    normalX /= separation;
    normalZ /= separation;
    const approachHistory = this.rush;
    const base = neighborId * 4;
    const relativeVx = athlete.vx - neighbor.vx;
    const relativeVz = athlete.vz - neighbor.vz;
    if (relativeVx * relativeVx + relativeVz * relativeVz > approachHistory[base] * approachHistory[base] + approachHistory[base + 1] * approachHistory[base + 1]) {
      approachHistory[base] = relativeVx;
      approachHistory[base + 1] = relativeVz;
      approachHistory[base + 2] = athlete.vx;
      approachHistory[base + 3] = athlete.vz;
    }
    if (separation > this.room + otherBody.room + .08 || Math.abs(neighbor.y - athlete.y) > 1) {
      return;
    }
    const newContact = this.apart[neighborId] > contactResetSeconds;
    const closingSpeed2 = -(approachHistory[base] * normalX + approachHistory[base + 1] * normalZ);
    this.apart[neighborId] = 0;
    if (!newContact || closingSpeed2 < minImpactSpeed) {
      return;
    }
    const impact = motionSmoothstep(minImpactSpeed / 2, fullImpactSpeed, closingSpeed2 * otherBody.mass / (this.mass + otherBody.mass));
    if (impact < this.hard * (1 - motionSmoothstep(impactFadeStart, impactFadeEnd, this.age))) {
      return;
    }
    this.age = 0;
    this.hard = impact;
    this.run = motionUnit(-(approachHistory[base + 2] * normalX + approachHistory[base + 3] * normalZ) / closingSpeed2);
    this.ax = normalX;
    this.az = normalZ;
    this.who = neighborId;
    const impactSide = this.beside(normalX, normalZ);
    this.side = Math.abs(impactSide) > .25 ? motionClamp(impactSide * 1.6, -1, 1) : .5 * (this.def.hand === "L" ? -1 : 1);
  }
  expect(athlete, neighbor, otherBody, neighborIndex) {
    const {
      faces,
      comes,
      line,
      sn,
      cs
    } = this;
    const face = faces[neighborIndex * 2];
    const face2 = faces[neighborIndex * 2 + 1];
    const otherPose = otherBody.drawn;
    const dx = neighbor.x - athlete.x;
    const dz = neighbor.z - athlete.z;
    const value4 = neighbor.vx - athlete.vx;
    const value5 = neighbor.vz - athlete.vz;
    const lookaheadSeconds = contactLookaheadSeconds * motionSmoothstep(.3, 1.5, -(dx * value4 + dz * value5) / (Math.sqrt(dx * dx + dz * dz) || 1));
    const value6 = comes[neighborIndex * 3] = dx + value4 * lookaheadSeconds;
    const value7 = comes[neighborIndex * 3 + 1] = neighbor.y - athlete.y;
    const value8 = comes[neighborIndex * 3 + 2] = dz + value5 * lookaheadSeconds;
    for (let index16 = 0; index16 < 9; index16 += 3) {
      const value9 = neighborIndex * 9 + index16;
      const value10 = value6 + otherPose[index16] * face2 + otherPose[index16 + 2] * face;
      const value11 = value8 + otherPose[index16 + 2] * face2 - otherPose[index16] * face;
      line[value9] = value10 * cs - value11 * sn;
      line[value9 + 1] = value7 + otherPose[index16 + 1];
      line[value9 + 2] = value10 * sn + value11 * cs;
    }
    const value12 = neighborIndex * 9;
    const value13 = (line[value12] + line[value12 + 3]) / 2 - this.trunk[3];
    const value14 = (line[value12 + 2] + line[value12 + 5]) / 2 - this.trunk[5];
    const value15 = this.sol.armLen + otherBody.girth + .3;
    if (value13 * value13 + value14 * value14 < value15 * value15) {
      this.near = true;
    }
  }
  settle() {
    const {
      drawn,
      sol: {
        P: value4,
        G: value5,
        d: value6
      },
      o: value7
    } = this;
    rotateVector(value7, 0, value5, 16, 0, value6.headH * .5, 0);
    for (let index16 = 0; index16 < 3; index16++) {
      drawn[index16] = value4[index16];
      drawn[3 + index16] = value4[9 + index16];
      drawn[6 + index16] = value4[12 + index16] + value7[index16];
    }
  }
  pose(pose, rigScale) {
    const {
      p: offsets,
      w: weights,
      sn: sinYaw,
      cs: cosYaw
    } = this;
    const magnitude = Math.sqrt(offsets[0] * offsets[0] + offsets[2] * offsets[2]);
    const value4 = magnitude > 1e-6 ? maxHandDisplacement * Math.tanh(magnitude / maxHandDisplacement) / magnitude : 1;
    const value5 = offsets[0] * value4;
    const value6 = offsets[2] * value4;
    pose[hipX] += (value5 * cosYaw - value6 * sinYaw) / rigScale;
    pose[hipZ] += (value5 * sinYaw + value6 * cosYaw) / rigScale;
    let ratio = (offsets[3] - value5) / this.bend;
    let ratio2 = (offsets[5] - value6) / this.bend;
    const magnitude2 = Math.sqrt(ratio * ratio + ratio2 * ratio2);
    const value7 = magnitude2 > 1e-6 ? .4 * Math.tanh(magnitude2 / .4) * toDegrees / magnitude2 : 0;
    ratio *= value7;
    ratio2 *= value7;
    const value8 = ratio * cosYaw - ratio2 * sinYaw;
    const value9 = ratio * sinYaw + ratio2 * cosYaw;
    const value10 = pose[pelvisYaw] * toRadians;
    const sine = Math.sin(value10);
    const cosine = Math.cos(value10);
    const value11 = value10 + pose[spineYaw] * .7 * toRadians;
    const sine2 = Math.sin(value11);
    const cosine2 = Math.cos(value11);
    pose[pelvisPitch] += .2 * (value8 * sine + value9 * cosine);
    pose[pelvisRoll] += .2 * (value8 * cosine - value9 * sine);
    pose[spinePitch] += .8 * (value8 * sine2 + value9 * cosine2);
    pose[spineRoll] += .8 * (value8 * cosine2 - value9 * sine2);
    pose[spineYaw] += weights[0];
    const value12 = (offsets[6] * cosYaw - offsets[8] * sinYaw) * 200;
    const value13 = (offsets[6] * sinYaw + offsets[8] * cosYaw) * 200;
    pose[headPitch] += value12 * sine2 + value13 * cosine2;
    pose[headRoll] += value12 * cosine2 - value13 * sine2;
    for (let index16 = 0; index16 < 2; index16++) {
      const value14 = index16 ? rightArm : leftArm;
      const weight = weights[1 + index16];
      if (!(weight <= .001)) {
        pose[value14 + shoulderPitch] = motionLerp(pose[value14 + shoulderPitch], 46, weight);
        pose[value14 + shoulderSpread] = motionLerp(pose[value14 + shoulderSpread], 24, weight);
        pose[value14 + shoulderTwist] = motionLerp(pose[value14 + shoulderTwist], -34, weight);
        pose[value14 + elbowBend] = motionLerp(pose[value14 + elbowBend], 98, weight);
      }
    }
  }
  out(x, y, z) {
    const {
      crowd,
      line
    } = this;
    let enabled2 = false;
    for (let index16 = 0; index16 < 2; index16++) {
      const record = crowd.near[index16];
      const value4 = record.id < 0 ? null : crowd.bodies[record.id];
      if (!value4) {
        continue;
      }
      const value5 = index16 * 9;
      const value6 = line[value5 + 3] - line[value5];
      const value7 = line[value5 + 4] - line[value5 + 1];
      const value8 = line[value5 + 5] - line[value5 + 2];
      const value9 = motionUnit(((x[0] - line[value5]) * value6 + (x[1] - line[value5 + 1]) * value7 + (x[2] - line[value5 + 2]) * value8) / (value6 * value6 + value7 * value7 + value8 * value8 || 1));
      if (separateContactPoint(x, line[value5] + value6 * value9, line[value5 + 1] + value7 * value9, line[value5 + 2] + value8 * value9, value4.girth + y, z)) {
        enabled2 = true;
      }
      if (separateContactPoint(x, line[value5 + 6], line[value5 + 7], line[value5 + 8], value4.skull + y, z)) {
        enabled2 = true;
      }
    }
    return enabled2;
  }
  ball(first, second) {
    const {
      crowd,
      q: value4,
      sn,
      cs,
      faces,
      comes
    } = this;
    if (crowd) {
      for (let index16 = 0; index16 < 2; index16++) {
        const record = crowd.near[index16];
        const value5 = record.id < 0 ? null : crowd.bodies[record.id];
        if (!value5) {
          continue;
        }
        const face = faces[index16 * 2];
        const face2 = faces[index16 * 2 + 1];
        const value6 = first[0] * cs + first[2] * sn - comes[index16 * 3];
        const value7 = first[1] - comes[index16 * 3 + 1];
        const value8 = first[2] * cs - first[0] * sn - comes[index16 * 3 + 2];
        if (value6 * value6 + value8 * value8 > 1.2) {
          continue;
        }
        const value9 = value6 * face2 - value8 * face;
        const value10 = value6 * face + value8 * face2;
        value4[0] = value9;
        value4[1] = value7;
        value4[2] = value10;
        value5.clear(value4, 0, second, true);
        const value11 = value4[0] - value9;
        const value12 = value4[2] - value10;
        const value13 = value11 * face2 + value12 * face;
        const value14 = value12 * face2 - value11 * face;
        first[0] += value13 * cs - value14 * sn;
        first[1] += value4[1] - value7;
        first[2] += value13 * sn + value14 * cs;
      }
    }
  }
  hand(value4) {
    if (!this.near) {
      return;
    }
    const {
      sol,
      o: value5
    } = this;
    const point = sol.hand[value4];
    const value6 = this.w[3 + value4];
    if (value6 > .01) {
      this.land(value4, value6);
    }
    const value7 = point.x;
    const value8 = point.y;
    const value9 = point.z;
    this.shorten(value4);
    this.palm(value4, .03, 9);
    sol.elbow(value4, value5);
    const value10 = value5[0] = (value5[0] + point.x) / 2;
    const value11 = value5[1] = (value5[1] + point.y) / 2;
    const value12 = value5[2] = (value5[2] + point.z) / 2;
    if (this.out(value5, .035, 9)) {
      point.x += (value5[0] - value10) * 1.6;
      point.y += (value5[1] - value11) * 1.6;
      point.z += (value5[2] - value12) * 1.6;
    }
    const value13 = point.x - value7;
    const value14 = point.y - value8;
    const value15 = point.z - value9;
    const magnitude = Math.sqrt(value13 * value13 + value14 * value14 + value15 * value15);
    const value16 = magnitude > 1e-6 ? maxBodyDisplacement * Math.tanh(magnitude / maxBodyDisplacement) / magnitude : 1;
    point.x = value7 + value13 * value16;
    point.y = value8 + value14 * value16;
    point.z = value9 + value15 * value16;
  }
  palm(x, y, z) {
    const {
      sol,
      o: value4
    } = this;
    const point = sol.hand[x];
    rotateVector(value4, 3, point.q, 0, 0, -sol.d.palm * .8, 0);
    const value5 = value4[0] = point.x + value4[3];
    const value6 = value4[1] = point.y + value4[4];
    const value7 = value4[2] = point.z + value4[5];
    if (this.out(value4, y, z)) {
      point.x += value4[0] - value5;
      point.y += value4[1] - value6;
      point.z += value4[2] - value7;
    }
  }
  keepOut(x, y, z, w) {
    const {
      sol,
      o: value4,
      last,
      lastV,
      lastWas
    } = this;
    const point = sol.hand[x];
    const value5 = x * 3;
    const value6 = point.x;
    const value7 = point.y;
    const value8 = point.z;
    const value9 = this.near && y;
    if (!value9 && Math.abs(last[value5]) + Math.abs(last[value5 + 1]) + Math.abs(last[value5 + 2]) < 1e-4) {
      last.fill(0, value5, value5 + 3);
      lastV.fill(0, value5, value5 + 3);
      lastWas.fill(0, value5, value5 + 3);
      return;
    }
    if (value9) {
      this.palm(x, .01, .07);
      sol.elbow(x, value4);
      const value10 = value4[0] = (value4[0] + point.x) / 2;
      const value11 = value4[1] = (value4[1] + point.y) / 2;
      const value12 = value4[2] = (value4[2] + point.z) / 2;
      if (this.out(value4, .01, .07)) {
        point.x += (value4[0] - value10) * 1.6;
        point.y += (value4[1] - value11) * 1.6;
        point.z += (value4[2] - value12) * 1.6;
      }
    }
    if (w) {
      last[value5] = lastWas[value5] = point.x - value6;
      last[value5 + 1] = lastWas[value5 + 1] = point.y - value7;
      last[value5 + 2] = lastWas[value5 + 2] = point.z - value8;
      lastV.fill(0, value5, value5 + 3);
    } else {
      if (z > 1e-4) {
        followPoint(last, lastV, lastWas, value5, point.x - value6, point.y - value7, point.z - value8, ...handContactSpring, z);
      }
    }
    point.x = value6 + last[value5];
    point.y = value7 + last[value5 + 1];
    point.z = value8 + last[value5 + 2];
    if (value9) {
      this.elbow(x);
    }
  }
  shorten(value4) {
    const {
      sol,
      crowd,
      line
    } = this;
    const point = sol.hand[value4];
    const value5 = sol.P;
    const value6 = sol.shoulder(value4);
    for (let index16 = 0; index16 < 2; index16++) {
      const record = crowd.near[index16];
      const value7 = record.id < 0 ? null : crowd.bodies[record.id];
      if (!value7) {
        continue;
      }
      const value8 = index16 * 9;
      const value9 = point.x - value5[value6];
      const value10 = point.y - value5[value6 + 1];
      const value11 = point.z - value5[value6 + 2];
      const value12 = line[value8 + 3] - line[value8];
      const value13 = line[value8 + 4] - line[value8 + 1];
      const value14 = line[value8 + 5] - line[value8 + 2];
      const value15 = value5[value6] - line[value8];
      const value16 = value5[value6 + 1] - line[value8 + 1];
      const value17 = value5[value6 + 2] - line[value8 + 2];
      const value18 = value7.girth + .03;
      const value19 = value9 * value9 + value10 * value10 + value11 * value11 || 1e-6;
      const value20 = value12 * value12 + value13 * value13 + value14 * value14 || 1e-6;
      const value21 = value9 * value12 + value10 * value13 + value11 * value14;
      const value22 = value9 * value15 + value10 * value16 + value11 * value17;
      const value23 = value12 * value15 + value13 * value16 + value14 * value17;
      const value24 = motionUnit((value23 * value19 - value21 * value22) / Math.max(1e-6, value19 * value20 - value21 * value21));
      const value25 = motionUnit((value21 * value24 - value22) / value19);
      const value26 = value15 + value9 * value25 - value12 * value24;
      const value27 = value16 + value10 * value25 - value13 * value24;
      const value28 = value17 + value11 * value25 - value14 * value24;
      const magnitude = Math.sqrt(value26 * value26 + value27 * value27 + value28 * value28);
      if (magnitude >= value18) {
        continue;
      }
      const value29 = motionLerp(1, Math.max(.35, value25 - Math.sqrt((value18 * value18 - magnitude * magnitude) / value19)), motionSmoothstep(value18, .3 * value18, magnitude));
      point.x = value5[value6] + value9 * value29;
      point.y = value5[value6 + 1] + value10 * value29;
      point.z = value5[value6 + 2] + value11 * value29;
    }
  }
  land(first, second) {
    const {
      crowd,
      sol,
      line
    } = this;
    const value4 = crowd.near[0].id === this.who ? 0 : 1;
    const value5 = crowd.near[value4].id === this.who ? crowd.bodies[this.who] : null;
    if (!value5) {
      return;
    }
    const value6 = value4 * 9;
    const value7 = sol.shoulder(first);
    const value8 = sol.P;
    const value9 = motionUnit((value8[value7 + 1] - .12 - line[value6 + 1]) / Math.max(.1, line[value6 + 4] - line[value6 + 1]));
    const value10 = value5.girth + .02;
    const value11 = this.ax * this.cs - this.az * this.sn;
    const value12 = this.ax * this.sn + this.az * this.cs;
    const value13 = motionLerp(line[value6], line[value6 + 3], value9) + value11 * value10 + (first ? -.13 : .13) - value8[value7];
    const value14 = motionLerp(line[value6 + 1], line[value6 + 4], value9) - value8[value7 + 1];
    const value15 = motionLerp(line[value6 + 2], line[value6 + 5], value9) + value12 * value10 - value8[value7 + 2];
    const value16 = Math.hypot(value13, value14, value15) || 1;
    const ratio = motionClamp(value16 - sol.d.palm, sol.armLen * .4, sol.armLen * .95) / value16;
    sol.reach(first, value13 * ratio, value14 * ratio, value15 * ratio, second);
  }
  elbow(value4) {
    const {
      sol,
      o: value5
    } = this;
    const value6 = sol.hand[value4];
    for (let index16 = 0; index16 < 2; index16++) {
      sol.elbow(value4, value5);
      const value7 = value5[0];
      const value8 = value5[1];
      const value9 = value5[2];
      if (!this.out(value5, .045, 9)) {
        return;
      }
      value6.px = value5[3] * value5[6] + value5[0] - value7;
      value6.py = value5[4] * value5[6] + value5[1] - value8;
      value6.pz = value5[5] * value5[6] + value5[2] - value9;
    }
  }
}
function separateContactPoint(point, x, y, z, radius, weight) {
  const value = point[0] - x;
  const value2 = point[1] - y;
  const value3 = point[2] - z;
  const magnitude = Math.sqrt(value * value + value2 * value2 + value3 * value3);
  const value4 = radius * .25;
  if (magnitude >= radius + value4) {
    return false;
  }
  const value5 = 1 + (smoothMax(magnitude, radius, value4) / Math.max(magnitude, .02) - 1) * (1 - motionSmoothstep(weight, weight * 2, radius - magnitude));
  point[0] = x + value * value5;
  point[1] = y + value2 * value5;
  point[2] = z + value3 * value5;
  return true;
}

export { BodyContactResponse }
