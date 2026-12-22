// Fixed substeps, strand contacts and cloth clearance in metres. See issues 078.

import { Matrix4, Quaternion, Vector3 } from 'three'
import { clampBodyValue, mixBodyValue, smoothBodyStep } from './fields.js'

const shellFullTurn = Math.PI * 2;
const attachmentGravityMetersPerSecondSquared = 9.81;
const maxRootSpeed = 24;
const attachmentStepSeconds = 1 / 120;
const settleSteps = 45;
const shellEdgeFalloff = .03;
const collisionClearance = .005;
const shellPointScratch = new Vector3();
const shellTransformScratch = new Matrix4();
const strandRotationScratch = new Quaternion();
// Sample tilted torso sections around a bone and estimate signed clearance with a 6 mm finite difference to push strands along the bind Z axis.
let TorsoCollisionShell = class {
  constructor(boneIndex2, rowCount, columnCount, sampleRadius) {
    this.bone = boneIndex2;
    this.rows = rowCount;
    this.cols = columnCount;
    const ray = new Float64Array(6);
    let maxHorizontalRadius = 0;
    this.foot = new Float32Array(rowCount + 1);
    this.sin = new Float32Array(rowCount + 1);
    this.cos = new Float32Array(rowCount + 1);
    this.R = new Float32Array((rowCount + 1) * columnCount);
    for (let index16 = 0; index16 <= rowCount; index16++) {
      for (let index17 = 0; index17 < columnCount; index17++) {
        this.R[index16 * columnCount + index17] = sampleRadius(index16, index17 / columnCount * shellFullTurn, ray);
      }
      this.foot[index16] = ray[1];
      this.sin[index16] = ray[4];
      this.cos[index16] = Math.hypot(ray[3], ray[5]);
      for (let index18 = 0; index18 < columnCount; index18++) {
        maxHorizontalRadius = Math.max(maxHorizontalRadius, this.R[index16 * columnCount + index18] * this.cos[index16]);
      }
    }
    this.wide = maxHorizontalRadius;
  }
  foot;
  sin;
  cos;
  R;
  wide;
  n = new Float64Array(3);
  q = new Float64Array(4);
  level(row, horizontalDistance) {
    return this.foot[row] + horizontalDistance * this.sin[row] / this.cos[row];
  }
  along() {
    const {
      rows: rowCount,
      cols: columnCount,
      cos: rowCosines,
      R: radii,
      q: probe
    } = this;
    const x = probe[0];
    const y = probe[1];
    const z = probe[2];
    const horizontalDistance = Math.sqrt(x * x + z * z);
    if (y <= this.level(0, horizontalDistance) || y >= this.level(rowCount, horizontalDistance)) {
      probe[3] = horizontalDistance;
      return;
    }
    let lowerRow = 0;
    let upperRow = rowCount;
    for (; upperRow - lowerRow > 1;) {
      const value4 = lowerRow + upperRow >> 1;
      if (this.level(value4, horizontalDistance) <= y) {
        lowerRow = value4;
      } else {
        upperRow = value4;
      }
    }
    const lowerHeight = this.level(lowerRow, horizontalDistance);
    const rowFraction = (y - lowerHeight) / (this.level(upperRow, horizontalDistance) - lowerHeight || 1);
    const fractionalColumn = (Math.atan2(x, z) / shellFullTurn + 1) % 1 * columnCount;
    const leftColumn = Math.min(columnCount - 1, Math.floor(fractionalColumn));
    const rightColumn = (leftColumn + 1) % columnCount;
    probe[3] = horizontalDistance / mixBodyValue(rowCosines[lowerRow], rowCosines[upperRow], rowFraction) - mixBodyValue(mixBodyValue(radii[lowerRow * columnCount + leftColumn], radii[lowerRow * columnCount + rightColumn], fractionalColumn - leftColumn), mixBodyValue(radii[upperRow * columnCount + leftColumn], radii[upperRow * columnCount + rightColumn], fractionalColumn - leftColumn), rowFraction);
  }
  near() {
    const {
      n: normal,
      q: probe
    } = this;
    const stepMeters = .006;
    const x = probe[0];
    const y = probe[1];
    const z = probe[2];
    this.along();
    const radialGap = probe[3];
    probe[0] = x + stepMeters;
    this.along();
    normal[0] = (probe[3] - radialGap) / stepMeters;
    probe[0] = x;
    probe[1] = y + stepMeters;
    this.along();
    normal[1] = (probe[3] - radialGap) / stepMeters;
    probe[1] = y;
    probe[2] = z + stepMeters;
    this.along();
    normal[2] = (probe[3] - radialGap) / stepMeters;
    probe[2] = z;
    const gradientLength = Math.sqrt(normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]) || 1;
    normal[0] /= gradientLength;
    normal[1] /= gradientLength;
    normal[2] /= gradientLength;
    probe[3] = radialGap / gradientLength;
  }
  section(x, y, z) {
    const {
      rows: rowCount,
      cols: columnCount,
      cos: rowCosines,
      R: radii,
      n: sectionRadii
    } = this;
    const horizontalDistance = Math.sqrt(x * x + z * z);
    let row = 0;
    for (; row < rowCount && this.level(row, horizontalDistance) < y;) {
      row++;
    }
    const rowOffset = row * columnCount;
    const rowCosine = rowCosines[row];
    sectionRadii[0] = Math.max(.05, Math.max(radii[rowOffset + (columnCount >> 2)], radii[rowOffset + (columnCount * 3 >> 2)]) * rowCosine);
    sectionRadii[1] = Math.max(.05, radii[rowOffset] * rowCosine);
    sectionRadii[2] = Math.max(.05, radii[rowOffset + (columnCount >> 1)] * rowCosine);
    return sectionRadii;
  }
  gap(x, y, z) {
    const {
      q: probe
    } = this;
    probe[0] = x;
    probe[1] = y;
    probe[2] = z;
    this.near();
    return probe[3];
  }
  push(pointAndLimits) {
    const {
      n: normal,
      q: probe
    } = this;
    probe[0] = pointAndLimits[0];
    probe[1] = pointAndLimits[1];
    probe[2] = pointAndLimits[2];
    this.near();
    const penetration2 = pointAndLimits[3] - probe[3];
    const absNormalZ = Math.abs(normal[2]);
    if (penetration2 <= 0 || absNormalZ <= .3) {
      return false;
    }
    const horizontalDistance = Math.sqrt(pointAndLimits[0] * pointAndLimits[0] + pointAndLimits[2] * pointAndLimits[2]);
    const pushWeight = smoothBodyStep(.3, .6, absNormalZ) * smoothBodyStep(pointAndLimits[4], pointAndLimits[4] * .5, penetration2) * smoothBodyStep(0, shellEdgeFalloff, Math.min(this.level(this.rows, horizontalDistance) - pointAndLimits[1], pointAndLimits[1] - this.level(0, horizontalDistance)));
    if (pushWeight <= 0) {
      return false;
    }
    pointAndLimits[2] += Math.sign(normal[2]) * pushWeight * Math.min(penetration2 / absNormalZ, pointAndLimits[5]);
    return true;
  }
};
// Keep motion state per model and defer reset until the next update, which places masses at rest and settles rings before strands for 45 steps apiece at 1/60 s without rewinding the wind clock.
class AttachmentDynamics {
  constructor(bones, bind, root, seed) {
    this.bones = bones;
    this.bind = bind;
    this.root = root;
    this.time = seed * 1.7;
  }
  strands = [];
  rings = [];
  masses = [];
  balls = [];
  thighs = [];
  fronts = [];
  flat = new Float64Array(4);
  sized = false;
  laps = false;
  world = new Float64Array(0);
  cold = true;
  shell = null;
  trunks = [];
  out = new Matrix4();
  in = new Matrix4();
  pt = new Float64Array(6);
  go = new Float64Array(14);
  numbers = new Map();
  carriers = [];
  home = new Matrix4();
  wind = new Float64Array(3);
  time;
  ball(boneIndex2, bindCenter, radius) {
    this.balls.push({
      bone: this.bones[boneIndex2],
      c: new Vector3(bindCenter[0], bindCenter[1], bindCenter[2]).applyMatrix4(this.bind[boneIndex2].clone().invert()),
      r: radius
    });
    this.world = new Float64Array(this.balls.length * 4);
  }
  thigh(thighIndex, shinIndex, hipRadius, kneeRadius, widthScale = 1) {
    const thighFrame = new Float64Array(11);
    const thighBind = this.bind[thighIndex].elements;
    const shinBind = this.bind[shinIndex].elements;
    writeThighFrame(thighBind, shinBind, thighFrame);
    this.thighs.push({
      bone: this.bones[thighIndex],
      knee: this.bones[shinIndex],
      r0: hipRadius,
      r1: kneeRadius,
      wide: widthScale,
      a: thighFrame
    });
  }
  front(boneIndex2, bindPoint, bindNormal) {
    const inverseBind = this.bind[boneIndex2].clone().invert();
    this.fronts.push({
      bone: this.bones[boneIndex2],
      at: new Vector3(...bindPoint).applyMatrix4(inverseBind),
      out: new Vector3(...bindNormal).transformDirection(inverseBind),
      c: bindPoint,
      n: bindNormal
    });
  }
  chest(chestShell) {
    this.shell = chestShell;
    this.trunk(chestShell);
  }
  trunk(torsoShell) {
    this.trunks.push({
      s: torsoShell,
      in: new Matrix4()
    });
  }
  gap(worldX, worldY, worldZ, contactData, offset, maxGap) {
    const {
      balls: spheres,
      world: worldSpheres,
      thighs,
      trunks: torsoShells
    } = this;
    let closestGap = maxGap;
    let radius = 0;
    let radialX = 0;
    let radialY = 0;
    let radialZ = 0;
    let axisX = 0;
    let axisY = 0;
    let axisZ = 0;
    for (let index16 = 0; index16 < spheres.length * 4; index16 += 4) {
      const value4 = worldX - worldSpheres[index16];
      const value5 = worldY - worldSpheres[index16 + 1];
      const value6 = worldZ - worldSpheres[index16 + 2];
      const value7 = Math.sqrt(value4 * value4 + value5 * value5 + value6 * value6) - worldSpheres[index16 + 3];
      const value8 = Math.sqrt(value4 * value4 + value6 * value6) || 1;
      if (value7 < closestGap) {
        closestGap = value7;
        radius = worldSpheres[index16 + 3];
        radialX = value4;
        radialY = value5;
        radialZ = value6;
        axisX = -value6 / value8;
        axisY = 0;
        axisZ = value4 / value8;
      }
    }
    for (const {
      a: thigh,
      r0,
      r1
    } of thighs) {
      let result2 = worldX - thigh[0];
      let result3 = worldY - thigh[1];
      let result4 = worldZ - thigh[2];
      const value9 = clampBodyValue(result2 * thigh[3] + result3 * thigh[4] + result4 * thigh[5], 0, thigh[6]);
      const value10 = mixBodyValue(r0, r1, value9 / thigh[6]);
      result2 -= value9 * thigh[3];
      result3 -= value9 * thigh[4];
      result4 -= value9 * thigh[5];
      const value11 = Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4) - value10;
      if (value11 < closestGap) {
        closestGap = value11;
        radius = value10;
        radialX = result2;
        radialY = result3;
        radialZ = result4;
        axisX = thigh[3];
        axisY = thigh[4];
        axisZ = thigh[5];
      }
    }
    if (radius) {
      const ratio = 1 / (Math.max(1e-6, closestGap + radius) * radius);
      contactData[offset] = worldX - radialX;
      contactData[offset + 1] = worldY - radialY;
      contactData[offset + 2] = worldZ - radialZ;
      contactData[offset + 4] = radialX * ratio;
      contactData[offset + 5] = radialY * ratio;
      contactData[offset + 6] = radialZ * ratio;
      contactData[offset + 8] = (radialY * axisZ - radialZ * axisY) * ratio;
      contactData[offset + 9] = (radialZ * axisX - radialX * axisZ) * ratio;
      contactData[offset + 10] = (radialX * axisY - radialY * axisX) * ratio;
    }
    for (const torsoShell of torsoShells) {
      shellPointScratch.set(worldX, worldY, worldZ).applyMatrix4(torsoShell.in);
      if (shellPointScratch.x * shellPointScratch.x + shellPointScratch.z * shellPointScratch.z > (torsoShell.s.wide + closestGap) ** 2) {
        continue;
      }
      const value12 = torsoShell.s.gap(shellPointScratch.x, shellPointScratch.y, shellPointScratch.z);
      if (value12 >= closestGap) {
        continue;
      }
      closestGap = value12;
      const elements = torsoShell.in.elements;
      const value13 = torsoShell.s.section(shellPointScratch.x, shellPointScratch.y, shellPointScratch.z);
      const value14 = value13[0];
      const ratio2 = (value13[1] + value13[2]) / 2;
      const value15 = (value13[1] - value13[2]) / 2 - shellPointScratch.z;
      for (let index17 = 0; index17 < 3; index17++) {
        const element = elements[index17 * 4];
        const element2 = elements[index17 * 4 + 2];
        contactData[offset + index17] = (index17 ? index17 > 1 ? worldZ : worldY : worldX) - shellPointScratch.x * element + value15 * element2;
        contactData[offset + 4 + index17] = element / value14;
        contactData[offset + 8 + index17] = element2 / ratio2;
      }
    }
    return closestGap;
  }
  add(boneIndices, bindTip, settings) {
    const segmentCount = boneIndices.length;
    const restDirections = new Float64Array(segmentCount * 3);
    const gravityAdjustedTargets = new Float64Array(segmentCount * 3);
    const restLengths = new Float64Array(segmentCount);
    const limitCosSin = new Float64Array(segmentCount * 2);
    const bindPoints = new Float32Array((segmentCount + 1) * 3);
    const options2 = {
      stiff: settings.stiff,
      drag: settings.drag ?? 4,
      air: settings.air ?? 1.2,
      gravity: settings.gravity ?? 1,
      radius: settings.radius ?? .01,
      free: settings.free ?? false,
      slack: settings.slack ?? 0,
      firm: settings.firm ?? 0,
      root: settings.root ?? 1
    };
    shellPointScratch.setFromMatrixPosition(this.bind[boneIndices[0]]).toArray(bindPoints);
    for (let index16 = 0; index16 < segmentCount; index16++) {
      if (index16 + 1 < segmentCount) {
        shellPointScratch.setFromMatrixPosition(this.bind[boneIndices[index16 + 1]]);
      } else {
        shellPointScratch.set(bindTip[0], bindTip[1], bindTip[2]);
      }
      shellPointScratch.toArray(bindPoints, index16 * 3 + 3);
      shellPointScratch.applyMatrix4(shellTransformScratch.copy(this.bind[boneIndices[index16]]).invert());
      const value4 = shellPointScratch.length() || .001;
      const value5 = toBoneBindDirection([0, 1, 0], this.bind[boneIndices[index16]]);
      const ratio = (settings.limit ?? 2.4) / (1 + .5 * index16);
      restLengths[index16] = value4;
      limitCosSin[index16 * 2] = Math.cos(ratio);
      limitCosSin[index16 * 2 + 1] = Math.sin(ratio);
      shellPointScratch.toArray(gravityAdjustedTargets, index16 * 3);
      for (let index17 = 0; index17 < 3; index17++) {
        restDirections[index16 * 3 + index17] = gravityAdjustedTargets[index16 * 3 + index17] / value4;
        gravityAdjustedTargets[index16 * 3 + index17] += value5[index17] * options2.gravity * attachmentGravityMetersPerSecondSquared / (index16 ? options2.stiff : options2.stiff * options2.root);
      }
    }
    const chainBones = boneIndices.map(item26 => this.bones[item26]);
    this.laps ||= !!settings.over;
    this.strands.push({
      bones: chainBones,
      anchor: chainBones[0].parent,
      foot: chainBones[0].position,
      wall: settings.wall ? toBoneBindDirection(settings.wall, this.bind[boneIndices[0]]) : null,
      wave: settings.wave ? toBoneBindDirection(settings.wave, this.bind[boneIndices[0]]) : null,
      rest: restDirections,
      aim: gravityAdjustedTargets,
      len: restLengths,
      lim: limitCosSin,
      at: bindPoints,
      room: null,
      lap: settings.over && settings.wall ? new Float32Array(segmentCount * 2) : null,
      lie: settings.lies ? new Float32Array(segmentCount) : null,
      front: null,
      way: settings.wall ?? null,
      p: new Float64Array(segmentCount * 3),
      v: new Float64Array(segmentCount * 3),
      last: new Float64Array(7),
      o: options2
    });
  }
  ring(boneIndices, panels, closed, weighRootAndMidpoints, settings, weighTip = weighRootAndMidpoints, checkThighs = false, upperRingIndex = -1) {
    const {
      bend
    } = settings;
    const stiffnessScale = bend ? 1 / (upperRingIndex < 0 ? bend.at : 1 - bend.at) : 1;
    const options2 = {
      ...settings,
      stiff: settings.stiff * stiffnessScale,
      hold: settings.hold * stiffnessScale
    };
    const panelCount = panels.length;
    const midpointsPerPanel = panels[0].mid?.length ?? 0;
    const allocatePerPanel = value4 => new Float64Array(panelCount * value4);
    const skinInfluences = new Float32Array(8);
    const ring = {
      n: panelCount,
      closed,
      bones: boneIndices.map(item26 => this.bones[item26]),
      o: options2,
      up: this.rings[upperRingIndex] ?? null,
      W: allocatePerPanel(4),
      root: allocatePerPanel(3),
      tip: allocatePerPanel(3),
      aim: allocatePerPanel(3),
      out: allocatePerPanel(3),
      flare: allocatePerPanel(1),
      open: allocatePerPanel(2),
      give: allocatePerPanel(1),
      rk: new Uint8Array(panelCount * 4),
      rw: allocatePerPanel(4),
      tk: new Uint8Array(panelCount * 4),
      tw: allocatePerPanel(4),
      ways: midpointsPerPanel,
      mid: allocatePerPanel(midpointsPerPanel * 3),
      mk: new Uint8Array(panelCount * midpointsPerPanel * 4),
      mw: allocatePerPanel(midpointsPerPanel * 4),
      lever: allocatePerPanel(midpointsPerPanel),
      sunk: checkThighs ? allocatePerPanel((thighSampleFractions.length + 1) * 2) : null,
      lift: allocatePerPanel(1),
      want: allocatePerPanel(1),
      E: allocatePerPanel(8),
      P: allocatePerPanel(3),
      P0: allocatePerPanel(3),
      T: allocatePerPanel(3),
      T0: allocatePerPanel(3),
      A: allocatePerPanel(3),
      N: allocatePerPanel(3),
      B: allocatePerPanel(12),
      x: allocatePerPanel(3),
      v: allocatePerPanel(3),
      d: allocatePerPanel(3)
    };
    panels.forEach((item26, index16) => {
      const distance = Math.hypot(item26.tip[0] - item26.root[0], item26.tip[1] - item26.root[1], item26.tip[2] - item26.root[2]);
      const ratio = (item26.root[1] - item26.tip[1]) / distance;
      for (let index17 = 0; index17 < 3; index17++) {
        ring.root[index16 * 3 + index17] = item26.root[index17];
        ring.tip[index16 * 3 + index17] = item26.tip[index17];
        ring.out[index16 * 3 + index17] = item26.out[index17];
        const value4 = (index17 === 1 ? -1 : 0) - ratio * (item26.tip[index17] - item26.root[index17]) / distance;
        ring.aim[index16 * 3 + index17] = item26.tip[index17] - value4 * attachmentGravityMetersPerSecondSquared / options2.stiff;
      }
      ring.flare[index16] = Math.min(1.45, options2.flare * (item26.flare ?? 1));
      ring.open[index16 * 2] = Math.cos(ring.flare[index16]);
      ring.open[index16 * 2 + 1] = Math.sin(ring.flare[index16]);
      ring.give[index16] = options2.give * (item26.give ?? 1);
      const apply3 = (callback, value5, value6, value7, value8) => {
        callback(value5[0], value5[1], value5[2], skinInfluences);
        let result2 = 0;
        for (let index18 = 0; index18 < 4; index18++) {
          result2 += skinInfluences[index18 * 2 + 1];
        }
        for (let index19 = 0; index19 < 4; index19++) {
          value6[value8 * 4 + index19] = this.carrier(skinInfluences[index19 * 2]);
          value7[value8 * 4 + index19] = skinInfluences[index19 * 2 + 1] / (result2 || 1);
        }
      };
      apply3(weighRootAndMidpoints, item26.root, ring.rk, ring.rw, index16);
      apply3(weighTip, item26.tip, ring.tk, ring.tw, index16);
      item26.mid?.forEach((first, second) => {
        const value5 = index16 * midpointsPerPanel + second;
        ring.mid.set(first, value5 * 3);
        ring.lever[value5] = distance / Math.hypot(first[0] - item26.root[0], first[1] - item26.root[1], first[2] - item26.root[2]);
        apply3(weighRootAndMidpoints, first, ring.mk, ring.mw, value5);
      });
    });
    return this.rings.push(ring) - 1;
  }
  carrier(boneIndex2) {
    let carrierIndex = this.numbers.get(boneIndex2);
    if (carrierIndex === undefined) {
      this.numbers.set(boneIndex2, carrierIndex = this.carriers.length);
      const elements = shellTransformScratch.copy(this.bind[boneIndex2]).invert().elements;
      this.carriers.push({
        bone: this.bones[boneIndex2],
        inv: Float64Array.of(elements[0], elements[4], elements[8], elements[12], elements[1], elements[5], elements[9], elements[13], elements[2], elements[6], elements[10], elements[14]),
        m: new Float64Array(12)
      });
    }
    return carrierIndex;
  }
  mass(boneIndex2, settings) {
    const bone = this.bones[boneIndex2];
    this.masses.push({
      bone,
      rest: bone.position.clone(),
      o: {
        ...settings,
        gravity: settings.gravity ?? 0
      },
      s: new Float64Array(9)
    });
  }
  measure(strand, chestShell) {
    const {
      at: bindPoints,
      o: options2
    } = strand;
    const segmentCount = strand.bones.length;
    const midAndTipClearances = new Float32Array(segmentCount * 2);
    for (let index16 = 0, index17 = 0; index16 < segmentCount; index16++, index17 += 3) {
      midAndTipClearances[index16 * 2] = Math.min(options2.radius, chestShell.gap((bindPoints[index17] + bindPoints[index17 + 3]) / 2, (bindPoints[index17 + 1] + bindPoints[index17 + 4]) / 2, (bindPoints[index17 + 2] + bindPoints[index17 + 5]) / 2));
      midAndTipClearances[index16 * 2 + 1] = Math.min(options2.radius, chestShell.gap(bindPoints[index17 + 3], bindPoints[index17 + 4], bindPoints[index17 + 5]));
    }
    return midAndTipClearances;
  }
  bed(strand, planeOffsets) {
    const {
      at: bindPoints,
      o: options2
    } = strand;
    const tipOffset = planeOffsets.length * 3;
    const frontPlane = this.fronts.reduce((first, second) => second.n[0] * bindPoints[tipOffset] + second.n[2] * bindPoints[tipOffset + 2] > first.n[0] * bindPoints[tipOffset] + first.n[2] * bindPoints[tipOffset + 2] ? second : first);
    for (let index16 = 0; index16 < planeOffsets.length; index16++) {
      const value4 = index16 * 3 + 3;
      planeOffsets[index16] = Math.min(0, (bindPoints[value4] - frontPlane.c[0]) * frontPlane.n[0] + (bindPoints[value4 + 1] - frontPlane.c[1]) * frontPlane.n[1] + (bindPoints[value4 + 2] - frontPlane.c[2]) * frontPlane.n[2] - options2.radius);
    }
    strand.front = frontPlane;
  }
  clear() {
    const probe = this.pt;
    const worldToBind = this.in.elements;
    const bindToWorld = this.out.elements;
    let pointX = probe[0];
    let pointY = probe[1];
    let pointZ = probe[2];
    probe[0] = worldToBind[0] * pointX + worldToBind[4] * pointY + worldToBind[8] * pointZ + worldToBind[12];
    probe[1] = worldToBind[1] * pointX + worldToBind[5] * pointY + worldToBind[9] * pointZ + worldToBind[13];
    probe[2] = worldToBind[2] * pointX + worldToBind[6] * pointY + worldToBind[10] * pointZ + worldToBind[14];
    if (this.shell.push(probe)) {
      pointX = probe[0];
      pointY = probe[1];
      pointZ = probe[2];
      probe[0] = bindToWorld[0] * pointX + bindToWorld[4] * pointY + bindToWorld[8] * pointZ + bindToWorld[12];
      probe[1] = bindToWorld[1] * pointX + bindToWorld[5] * pointY + bindToWorld[9] * pointZ + bindToWorld[13];
      probe[2] = bindToWorld[2] * pointX + bindToWorld[6] * pointY + bindToWorld[10] * pointZ + bindToWorld[14];
      return true;
    }
    return false;
  }
  reset() {
    this.cold = true;
  }
  update(dt) {
    const {
      strands,
      rings,
      masses,
      balls: spheres,
      thighs,
      world: worldSpheres,
      shell: chestShell,
      cold: coldStart
    } = this;
    const invalidInterval = !(dt >= 0) || dt > .25;
    const frameSeconds = invalidInterval ? 0 : Math.min(dt, 1 / 15);
    const substeps = Math.max(1, Math.round(frameSeconds / attachmentStepSeconds));
    if (chestShell && (this.out.copy(this.bind[chestShell.bone]).invert().premultiply(this.bones[chestShell.bone].matrixWorld), this.in.copy(this.out).invert(), coldStart)) {
      for (const strand of strands) {
        if (!strand.room && !strand.o.free) {
          strand.room = this.measure(strand, chestShell);
        }
      }
    }
    for (let index16 = 0; index16 < spheres.length; index16++) {
      const sphere = spheres[index16];
      const elements = sphere.bone.matrixWorld.elements;
      const {
        x: value4,
        y: value5,
        z: value6
      } = sphere.c;
      worldSpheres[index16 * 4] = elements[0] * value4 + elements[4] * value5 + elements[8] * value6 + elements[12];
      worldSpheres[index16 * 4 + 1] = elements[1] * value4 + elements[5] * value5 + elements[9] * value6 + elements[13];
      worldSpheres[index16 * 4 + 2] = elements[2] * value4 + elements[6] * value5 + elements[10] * value6 + elements[14];
      worldSpheres[index16 * 4 + 3] = sphere.r;
    }
    for (const trunk of this.trunks) {
      trunk.in.copy(this.bones[trunk.s.bone].matrixWorld).invert().premultiply(this.bind[trunk.s.bone]);
    }
    this.blow(frameSeconds);
    for (const mass of masses) {
      this.shift(mass, frameSeconds, substeps, invalidInterval);
    }
    if (!this.sized) {
      for (const {
        n: ring,
        sunk,
        root,
        tip
      } of rings) {
        if (sunk) {
          for (let index17 = 0; index17 < ring; index17++) {
            thighs.forEach((item26, index23) => {
              const value14 = index17 * 3;
              const value15 = (index17 ? index17 - 1 : ring - 1) * 3;
              thighSampleFractions.forEach((item27, index25) => {
                for (let index26 = 0; index26 < 3; index26++) {
                  panelSampleScratch[index26] = mixBodyValue(root[value14 + index26], tip[value14 + index26], item27);
                }
                measureClothThighPenetration(item26);
                sunk[(index25 * ring + index17) * 2 + index23] = panelSampleScratch[4];
              });
              for (let index24 = 0; index24 < 3; index24++) {
                panelSampleScratch[index24] = (tip[value14 + index24] + tip[value15 + index24]) / 2;
              }
              measureClothThighPenetration(item26);
              sunk[(thighSampleFractions.length * ring + index17) * 2 + index23] = panelSampleScratch[4];
            });
          }
        }
      }
      for (const {
        lap,
        at,
        way
      } of strands) {
        if (lap && way) {
          for (let index18 = 0; index18 < lap.length; index18++) {
            const value7 = (index18 >> 1) * 3;
            for (let index19 = 0; index19 < 3; index19++) {
              strandContactOrigin[index19] = at[value7 + 3 + index19];
              strandWallDirection[index19] = way[index19];
              strandContactOffset[index19] = at[value7 + index19] - at[value7 + 3 + index19];
            }
            if (thighs[index18 & 1]) {
              computeStrandThighContact(thighs[index18 & 1]);
              lap[index18] = Math.max(0, contactResultScratch[3] + .004);
            }
          }
        }
      }
      this.sized = true;
    }
    for (const {
      bone,
      knee,
      a: thigh
    } of thighs) {
      const value8 = thigh[3];
      const value9 = thigh[4];
      const value10 = thigh[5];
      writeThighFrame(bone.matrixWorld.elements, knee.matrixWorld.elements, thigh);
      thigh[10] = frameSeconds > 0 && !coldStart ? Math.sqrt((thigh[3] - value8) ** 2 + (thigh[4] - value9) ** 2 + (thigh[5] - value10) ** 2) * thigh[6] / frameSeconds : 0;
    }
    if (rings.length || this.laps) {
      this.home.copy(this.root.matrixWorld).invert();
      for (const carrier of this.carriers) {
        const elements2 = carrier.bone.matrixWorld.elements;
        const {
          inv,
          m: carrier2
        } = carrier;
        for (let index20 = 0; index20 < 3; index20++) {
          const value11 = elements2[index20];
          const value12 = elements2[index20 + 4];
          const value13 = elements2[index20 + 8];
          for (let index21 = 0; index21 < 4; index21++) {
            carrier2[index20 * 4 + index21] = value11 * inv[index21] + value12 * inv[index21 + 4] + value13 * inv[index21 + 8];
          }
          carrier2[index20 * 4 + 3] += elements2[index20 + 12];
        }
      }
    }
    for (const ring2 of rings) {
      this.drape(ring2, frameSeconds, substeps, invalidInterval);
    }
    for (const strand2 of strands) {
      if (coldStart && strand2.lie && this.fronts.length) {
        this.bed(strand2, strand2.lie);
      }
      if (strand2.front) {
        const {
          bone: bone2,
          at: at2,
          out
        } = strand2.front;
        const elements3 = (bone2.parent === this.root ? shellTransformScratch.multiplyMatrices(this.root.matrixWorld, bone2.matrix) : bone2.matrixWorld).elements;
        const flat = this.flat;
        for (let index22 = 0; index22 < 3; index22++) {
          flat[index22] = elements3[index22] * out.x + elements3[index22 + 4] * out.y + elements3[index22 + 8] * out.z;
        }
        flat[3] = flat[0] * (elements3[0] * at2.x + elements3[4] * at2.y + elements3[8] * at2.z + elements3[12]) + flat[1] * (elements3[1] * at2.x + elements3[5] * at2.y + elements3[9] * at2.z + elements3[13]) + flat[2] * (elements3[2] * at2.x + elements3[6] * at2.y + elements3[10] * at2.z + elements3[14]);
      }
      this.hang(strand2, frameSeconds, substeps, invalidInterval);
    }
    this.cold = false;
  }
  blow(frameSeconds) {
    const timeSeconds = this.time += frameSeconds;
    const heading = .8 + .7 * Math.sin(timeSeconds * .11) + .35 * Math.sin(timeSeconds * .43 + 1);
    const horizontalStrength = .62 + .42 * Math.sin(timeSeconds * .83) + .3 * Math.sin(timeSeconds * 1.9 + .7) + .16 * Math.sin(timeSeconds * 4.3 + 2);
    this.wind[0] = Math.sin(heading) * horizontalStrength;
    this.wind[1] = .12 * Math.sin(timeSeconds * 1.3);
    this.wind[2] = Math.cos(heading) * horizontalStrength;
  }
  shift(mass, frameSeconds, substeps, invalidInterval) {
    const parentWorld = mass.bone.parent.matrixWorld.elements;
    const {
      rest: restPosition,
      o: options2,
      s: state
    } = mass;
    const localMatrix = mass.bone.matrix.elements;
    const targetX = parentWorld[0] * restPosition.x + parentWorld[4] * restPosition.y + parentWorld[8] * restPosition.z + parentWorld[12];
    const targetY = parentWorld[1] * restPosition.x + parentWorld[5] * restPosition.y + parentWorld[9] * restPosition.z + parentWorld[13];
    const targetZ = parentWorld[2] * restPosition.x + parentWorld[6] * restPosition.y + parentWorld[10] * restPosition.z + parentWorld[14];
    const targetDeltaX = targetX - state[6];
    const targetDeltaY = targetY - state[7];
    const targetDeltaZ = targetZ - state[8];
    const jumpThreshold = maxRootSpeed * frameSeconds + .02;
    if (this.cold || invalidInterval || frameSeconds <= 0 || targetDeltaX * targetDeltaX + targetDeltaY * targetDeltaY + targetDeltaZ * targetDeltaZ > jumpThreshold * jumpThreshold) {
      const value4 = this.cold || invalidInterval ? 0 : 1;
      state[0] = targetX + (state[0] - state[6]) * value4;
      state[1] = targetY + (state[1] - state[7]) * value4;
      state[2] = targetZ + (state[2] - state[8]) * value4;
      if (frameSeconds > 0 || !value4) {
        state[3] = state[4] = state[5] = 0;
      }
    } else {
      const ratio = frameSeconds / substeps;
      const value5 = Math.exp(-options2.damp * ratio);
      const ratio2 = targetDeltaX / frameSeconds;
      const ratio3 = targetDeltaY / frameSeconds;
      const ratio4 = targetDeltaZ / frameSeconds;
      const value6 = options2.gravity * attachmentGravityMetersPerSecondSquared;
      for (let index16 = 1; index16 <= substeps; index16++) {
        const ratio5 = index16 / substeps;
        const value7 = state[6] + targetDeltaX * ratio5;
        const value8 = state[7] + targetDeltaY * ratio5;
        const value9 = state[8] + targetDeltaZ * ratio5;
        let result2 = state[0] - value7 + ratio2 * ratio;
        let result3 = state[1] - value8 + ratio3 * ratio;
        let result4 = state[2] - value9 + ratio4 * ratio;
        const value10 = options2.stiff * (1 + 2 * (result2 * result2 + result3 * result3 + result4 * result4) / (options2.most * options2.most)) * ratio;
        state[3] = ratio2 + (state[3] - ratio2) * value5 - value10 * result2 + value6 * ratio * parentWorld[4];
        state[4] = ratio3 + (state[4] - ratio3) * value5 - value10 * result3 + value6 * ratio * (parentWorld[5] - 1);
        state[5] = ratio4 + (state[5] - ratio4) * value5 - value10 * result4 + value6 * ratio * parentWorld[6];
        result2 += state[3] * ratio - ratio2 * ratio;
        result3 += state[4] * ratio - ratio3 * ratio;
        result4 += state[5] * ratio - ratio4 * ratio;
        const magnitude = Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
        const value11 = magnitude > options2.most ? options2.most / magnitude : 1;
        if (value11 < 1) {
          state[3] = ratio2 + (state[3] - ratio2) * .5;
          state[4] = ratio3 + (state[4] - ratio3) * .5;
          state[5] = ratio4 + (state[5] - ratio4) * .5;
        }
        state[0] = value7 + result2 * value11;
        state[1] = value8 + result3 * value11;
        state[2] = value9 + result4 * value11;
      }
    }
    state[6] = targetX;
    state[7] = targetY;
    state[8] = targetZ;
    const offsetX = state[0] - targetX;
    const offsetY = state[1] - targetY;
    const offsetZ = state[2] - targetZ;
    localMatrix[12] = restPosition.x + parentWorld[0] * offsetX + parentWorld[1] * offsetY + parentWorld[2] * offsetZ;
    localMatrix[13] = restPosition.y + parentWorld[4] * offsetX + parentWorld[5] * offsetY + parentWorld[6] * offsetZ;
    localMatrix[14] = restPosition.z + parentWorld[8] * offsetX + parentWorld[9] * offsetY + parentWorld[10] * offsetZ;
    mass.bone.matrixWorld.multiplyMatrices(mass.bone.parent.matrixWorld, mass.bone.matrix);
  }
  drape(ring, frameSeconds, substeps, invalidInterval) {
    const {
      n: panelCount,
      up: upperRing,
      root: bindRoots,
      tip: bindTips,
      aim: bindTargets,
      out: bindNormals,
      rk: rootCarriers,
      rw: rootWeights,
      tk: tipCarriers,
      tw: tipWeights,
      ways: midpointsPerPanel,
      mid: bindMidpoints,
      mk: midCarriers,
      mw: midWeights,
      lever: leverRatios,
      P: worldRoots,
      P0: previousRoots,
      T: worldTargets,
      T0: previousTargets,
      A: aimOffsets,
      N: worldNormals,
      B: tipTransforms,
      x: positions2,
      v: velocities
    } = ring;
    const carriers = this.carriers;
    const coldStart = this.cold;
    for (let index16 = 0; index16 < panelCount; index16++) {
      const value4 = index16 * 3;
      const value5 = index16 * 12;
      for (let index17 = 0; index17 < 12; index17++) {
        tipTransforms[value5 + index17] = 0;
      }
      let result2 = 0;
      let result3 = 0;
      let result4 = 0;
      const bindRoot = bindRoots[value4];
      const bindRoot2 = bindRoots[value4 + 1];
      const bindRoot3 = bindRoots[value4 + 2];
      for (let index18 = 0; index18 < 4; index18++) {
        const tipWeight = tipWeights[index16 * 4 + index18];
        const rootWeight = rootWeights[index16 * 4 + index18];
        if (tipWeight > 0) {
          const value6 = carriers[tipCarriers[index16 * 4 + index18]].m;
          for (let index19 = 0; index19 < 12; index19++) {
            tipTransforms[value5 + index19] += tipWeight * value6[index19];
          }
        }
        if (rootWeight > 0 && !upperRing) {
          const value7 = carriers[rootCarriers[index16 * 4 + index18]].m;
          result2 += rootWeight * (value7[0] * bindRoot + value7[1] * bindRoot2 + value7[2] * bindRoot3 + value7[3]);
          result3 += rootWeight * (value7[4] * bindRoot + value7[5] * bindRoot2 + value7[6] * bindRoot3 + value7[7]);
          result4 += rootWeight * (value7[8] * bindRoot + value7[9] * bindRoot2 + value7[10] * bindRoot3 + value7[11]);
        }
      }
      const bindTip = bindTips[value4];
      const bindTip2 = bindTips[value4 + 1];
      const bindTip3 = bindTips[value4 + 2];
      const bindTarget = bindTargets[value4];
      const bindTarget2 = bindTargets[value4 + 1];
      const bindTarget3 = bindTargets[value4 + 2];
      const bindNormal = bindNormals[value4];
      const bindNormal2 = bindNormals[value4 + 1];
      const bindNormal3 = bindNormals[value4 + 2];
      previousRoots[value4] = worldRoots[value4];
      previousRoots[value4 + 1] = worldRoots[value4 + 1];
      previousRoots[value4 + 2] = worldRoots[value4 + 2];
      worldRoots[value4] = result2;
      worldRoots[value4 + 1] = result3;
      worldRoots[value4 + 2] = result4;
      previousTargets[value4] = worldTargets[value4];
      previousTargets[value4 + 1] = worldTargets[value4 + 1];
      previousTargets[value4 + 2] = worldTargets[value4 + 2];
      for (let index20 = 0; index20 < 3; index20++) {
        const value8 = value5 + index20 * 4;
        worldTargets[value4 + index20] = tipTransforms[value8] * bindTip + tipTransforms[value8 + 1] * bindTip2 + tipTransforms[value8 + 2] * bindTip3 + tipTransforms[value8 + 3];
        aimOffsets[value4 + index20] = tipTransforms[value8] * bindTarget + tipTransforms[value8 + 1] * bindTarget2 + tipTransforms[value8 + 2] * bindTarget3 + tipTransforms[value8 + 3] - worldTargets[value4 + index20];
        worldNormals[value4 + index20] = tipTransforms[value8] * bindNormal + tipTransforms[value8 + 1] * bindNormal2 + tipTransforms[value8 + 2] * bindNormal3;
      }
      const ratio = 1 / (Math.sqrt(worldNormals[value4] * worldNormals[value4] + worldNormals[value4 + 1] * worldNormals[value4 + 1] + worldNormals[value4 + 2] * worldNormals[value4 + 2]) || 1);
      worldNormals[value4] *= ratio;
      worldNormals[value4 + 1] *= ratio;
      worldNormals[value4 + 2] *= ratio;
      if (upperRing) {
        this.follow(ring, upperRing, index16);
        continue;
      }
      let result5 = 0;
      for (let index21 = index16 * midpointsPerPanel; index21 < (index16 + 1) * midpointsPerPanel; index21++) {
        const bindMidpoint = bindMidpoints[index21 * 3];
        const bindMidpoint2 = bindMidpoints[index21 * 3 + 1];
        const bindMidpoint3 = bindMidpoints[index21 * 3 + 2];
        let result6 = tipTransforms[value5] * bindMidpoint + tipTransforms[value5 + 1] * bindMidpoint2 + tipTransforms[value5 + 2] * bindMidpoint3 + tipTransforms[value5 + 3];
        let result7 = tipTransforms[value5 + 4] * bindMidpoint + tipTransforms[value5 + 5] * bindMidpoint2 + tipTransforms[value5 + 6] * bindMidpoint3 + tipTransforms[value5 + 7];
        let result8 = tipTransforms[value5 + 8] * bindMidpoint + tipTransforms[value5 + 9] * bindMidpoint2 + tipTransforms[value5 + 10] * bindMidpoint3 + tipTransforms[value5 + 11];
        for (let index22 = index21 * 4; index22 < index21 * 4 + 4; index22++) {
          const midWeight = midWeights[index22];
          if (midWeight > 0) {
            const value9 = carriers[midCarriers[index22]].m;
            result6 -= midWeight * (value9[0] * bindMidpoint + value9[1] * bindMidpoint2 + value9[2] * bindMidpoint3 + value9[3]);
            result7 -= midWeight * (value9[4] * bindMidpoint + value9[5] * bindMidpoint2 + value9[6] * bindMidpoint3 + value9[7]);
            result8 -= midWeight * (value9[8] * bindMidpoint + value9[9] * bindMidpoint2 + value9[10] * bindMidpoint3 + value9[11]);
          }
        }
        result5 = Math.min(result5, (result6 * worldNormals[value4] + result7 * worldNormals[value4 + 1] + result8 * worldNormals[value4 + 2] + collisionClearance) * leverRatios[index21]);
      }
      worldTargets[value4] -= result5 * worldNormals[value4];
      worldTargets[value4 + 1] -= result5 * worldNormals[value4 + 1];
      worldTargets[value4 + 2] -= result5 * worldNormals[value4 + 2];
    }
    if (ring.sunk) {
      this.lay(ring, frameSeconds, coldStart || invalidInterval);
    }
    for (let index23 = 0; index23 < panelCount; index23++) {
      const value10 = index23 * 3;
      const value11 = worldTargets[value10] - previousTargets[value10];
      const value12 = worldTargets[value10 + 1] - previousTargets[value10 + 1];
      const value13 = worldTargets[value10 + 2] - previousTargets[value10 + 2];
      const value14 = maxRootSpeed * frameSeconds + .02;
      if (coldStart) {
        positions2[value10] = worldTargets[value10];
        positions2[value10 + 1] = worldTargets[value10 + 1];
        positions2[value10 + 2] = worldTargets[value10 + 2];
        velocities[value10] = velocities[value10 + 1] = velocities[value10 + 2] = 0;
      } else if (invalidInterval || frameSeconds <= 0 || value11 * value11 + value12 * value12 + value13 * value13 > value14 * value14) {
        positions2[value10] += value11;
        positions2[value10 + 1] += value12;
        positions2[value10 + 2] += value13;
        if (frameSeconds > 0 || invalidInterval) {
          velocities[value10] = velocities[value10 + 1] = velocities[value10 + 2] = 0;
        }
      } else {
        continue;
      }
      for (let index24 = value10; index24 < value10 + 3; index24++) {
        previousRoots[index24] = worldRoots[index24];
        previousTargets[index24] = worldTargets[index24];
      }
    }
    if (coldStart) {
      for (let index25 = 0; index25 < settleSteps; index25++) {
        this.flap(ring, 1, 1 / 60, 0);
      }
    } else if (frameSeconds > 0) {
      for (let index26 = 1; index26 <= substeps; index26++) {
        this.flap(ring, index26 / substeps, frameSeconds / substeps, 1 / frameSeconds);
      }
    }
    this.fold(ring);
  }
  follow(ring, upperRing, panel) {
    const {
      root: bindRoots,
      tip: bindTips,
      P: worldRoots,
      T: worldTargets,
      N: worldNormals,
      B: tipTransforms,
      ways: midpointsPerPanel,
      mid: bindMidpoints,
      mk: midCarriers,
      mw: midWeights,
      lever: leverRatios
    } = ring;
    const {
      W: upperCrossAndDot
    } = upperRing;
    const {
      keep: bendRetention,
      most: maxRelativeBend
    } = ring.o.bend;
    const carriers = this.carriers;
    const pointOffset = panel * 3;
    const matrixOffset = panel * 12;
    const rotationOffset = panel * 4;
    const bindSpanX = bindTips[pointOffset] - bindRoots[pointOffset];
    const bindSpanY = bindTips[pointOffset + 1] - bindRoots[pointOffset + 1];
    const bindSpanZ = bindTips[pointOffset + 2] - bindRoots[pointOffset + 2];
    const crossLength = Math.sqrt(upperCrossAndDot[rotationOffset] * upperCrossAndDot[rotationOffset] + upperCrossAndDot[rotationOffset + 1] * upperCrossAndDot[rotationOffset + 1] + upperCrossAndDot[rotationOffset + 2] * upperCrossAndDot[rotationOffset + 2]);
    const upperAngle = Math.atan2(crossLength, upperCrossAndDot[rotationOffset + 3]);
    const halfFollowAngle = Math.max(bendRetention * upperAngle, upperAngle - maxRelativeBend) / 2;
    const axisScale = crossLength > 1e-5 ? Math.sin(halfFollowAngle) / crossLength : 0;
    const rotationW = Math.cos(halfFollowAngle);
    rotateMotionVector(upperCrossAndDot[rotationOffset] * axisScale, upperCrossAndDot[rotationOffset + 1] * axisScale, upperCrossAndDot[rotationOffset + 2] * axisScale, rotationW, tipTransforms[matrixOffset] * bindSpanX + tipTransforms[matrixOffset + 1] * bindSpanY + tipTransforms[matrixOffset + 2] * bindSpanZ, tipTransforms[matrixOffset + 4] * bindSpanX + tipTransforms[matrixOffset + 5] * bindSpanY + tipTransforms[matrixOffset + 6] * bindSpanZ, tipTransforms[matrixOffset + 8] * bindSpanX + tipTransforms[matrixOffset + 9] * bindSpanY + tipTransforms[matrixOffset + 10] * bindSpanZ);
    const upperTipX = upperRing.x[pointOffset];
    const upperTipY = upperRing.x[pointOffset + 1];
    const upperTipZ = upperRing.x[pointOffset + 2];
    const targetDeltaX = upperTipX + contactResultScratch[0] - worldTargets[pointOffset];
    const targetDeltaY = upperTipY + contactResultScratch[1] - worldTargets[pointOffset + 1];
    const targetDeltaZ = upperTipZ + contactResultScratch[2] - worldTargets[pointOffset + 2];
    rotateMotionVector(upperCrossAndDot[rotationOffset] * axisScale, upperCrossAndDot[rotationOffset + 1] * axisScale, upperCrossAndDot[rotationOffset + 2] * axisScale, rotationW, worldNormals[pointOffset], worldNormals[pointOffset + 1], worldNormals[pointOffset + 2]);
    const normalX = worldNormals[pointOffset] = contactResultScratch[0];
    const normalY = worldNormals[pointOffset + 1] = contactResultScratch[1];
    const normalZ = worldNormals[pointOffset + 2] = contactResultScratch[2];
    let inwardOffset = Math.min(0, targetDeltaX * normalX + targetDeltaY * normalY + targetDeltaZ * normalZ);
    for (let index16 = panel * midpointsPerPanel; index16 < (panel + 1) * midpointsPerPanel; index16++) {
      const bindMidpoint = bindMidpoints[index16 * 3];
      const bindMidpoint2 = bindMidpoints[index16 * 3 + 1];
      const bindMidpoint3 = bindMidpoints[index16 * 3 + 2];
      const value4 = bindMidpoint - bindRoots[pointOffset];
      const value5 = bindMidpoint2 - bindRoots[pointOffset + 1];
      const value6 = bindMidpoint3 - bindRoots[pointOffset + 2];
      rotateMotionVector(upperCrossAndDot[rotationOffset] * axisScale, upperCrossAndDot[rotationOffset + 1] * axisScale, upperCrossAndDot[rotationOffset + 2] * axisScale, rotationW, tipTransforms[matrixOffset] * value4 + tipTransforms[matrixOffset + 1] * value5 + tipTransforms[matrixOffset + 2] * value6, tipTransforms[matrixOffset + 4] * value4 + tipTransforms[matrixOffset + 5] * value5 + tipTransforms[matrixOffset + 6] * value6, tipTransforms[matrixOffset + 8] * value4 + tipTransforms[matrixOffset + 9] * value5 + tipTransforms[matrixOffset + 10] * value6);
      let result2 = upperTipX + contactResultScratch[0];
      let result3 = upperTipY + contactResultScratch[1];
      let result4 = upperTipZ + contactResultScratch[2];
      for (let index17 = index16 * 4; index17 < index16 * 4 + 4; index17++) {
        const midWeight = midWeights[index17];
        if (midWeight > 0) {
          const value7 = carriers[midCarriers[index17]].m;
          result2 -= midWeight * (value7[0] * bindMidpoint + value7[1] * bindMidpoint2 + value7[2] * bindMidpoint3 + value7[3]);
          result3 -= midWeight * (value7[4] * bindMidpoint + value7[5] * bindMidpoint2 + value7[6] * bindMidpoint3 + value7[7]);
          result4 -= midWeight * (value7[8] * bindMidpoint + value7[9] * bindMidpoint2 + value7[10] * bindMidpoint3 + value7[11]);
        }
      }
      inwardOffset = Math.min(inwardOffset, (result2 * normalX + result3 * normalY + result4 * normalZ + collisionClearance) * leverRatios[index16]);
    }
    worldRoots[pointOffset] = upperTipX;
    worldRoots[pointOffset + 1] = upperTipY;
    worldRoots[pointOffset + 2] = upperTipZ;
    worldTargets[pointOffset] += targetDeltaX - inwardOffset * normalX;
    worldTargets[pointOffset + 1] += targetDeltaY - inwardOffset * normalY;
    worldTargets[pointOffset + 2] += targetDeltaZ - inwardOffset * normalZ;
  }
  lay(ring, frameSeconds, snapLift) {
    const {
      n: panelCount,
      closed,
      P: worldRoots,
      T: worldTargets,
      N: worldNormals,
      E: liftFrames,
      lift: liftAngles,
      want: targetAngles,
      flare: flareLimits
    } = ring;
    const bindPenetrations = ring.sunk;
    const {
      thighs
    } = this;
    for (let index16 = 0; index16 < panelCount; index16++) {
      const value4 = index16 * 3;
      const value5 = index16 * 8;
      preparePanelLiftFrame(ring, index16);
      let result2 = 0;
      if (flareLimits[index16] > 0) {
        for (let index17 = 0, index18 = 1; index17 < 12 && index18 > .001; index17++) {
          index18 = 0;
          liftFrames[value5 + 7] = result2;
          computeLiftedPanelSpan(ring, index16);
          for (let index19 = 0; index19 < thighSampleFractions.length; index19++) {
            const thighSampleFraction = thighSampleFractions[index19];
            for (let index20 = 0; index20 < thighs.length; index20++) {
              panelSampleScratch[0] = worldRoots[value4] + thighSampleFraction * contactResultScratch[0];
              panelSampleScratch[1] = worldRoots[value4 + 1] + thighSampleFraction * contactResultScratch[1];
              panelSampleScratch[2] = worldRoots[value4 + 2] + thighSampleFraction * contactResultScratch[2];
              measureClothThighPenetration(thighs[index20]);
              const value6 = panelSampleScratch[4];
              const bindPenetration = bindPenetrations[(index19 * panelCount + index16) * 2 + index20];
              if (!(value6 - bindPenetration <= index18 * thighSampleFraction)) {
                panelSampleScratch[0] = worldRoots[value4];
                panelSampleScratch[1] = worldRoots[value4 + 1];
                panelSampleScratch[2] = worldRoots[value4 + 2];
                measureClothThighPenetration(thighs[index20]);
                index18 = Math.max(index18, (value6 - Math.max(bindPenetration, panelSampleScratch[3])) / thighSampleFraction);
              }
            }
          }
          result2 += index18 / (1.2 * liftFrames[value5 + 3]);
        }
      }
      targetAngles[index16] = Math.min(result2, maxPanelLiftRadians);
    }
    for (let index21 = 0, index22 = 1; index21 < 3 && index22; index21++) {
      index22 = 0;
      for (let index23 = closed ? 0 : 1; index23 < panelCount; index23++) {
        const value7 = index23 ? index23 - 1 : panelCount - 1;
        const value8 = index23 * 3;
        const value9 = value7 * 3;
        liftFrames[index23 * 8 + 7] = targetAngles[index23];
        liftFrames[value7 * 8 + 7] = targetAngles[value7];
        computeLiftedPanelSpan(ring, index23);
        let result3 = worldRoots[value8] + contactResultScratch[0];
        let result4 = worldRoots[value8 + 1] + contactResultScratch[1];
        let result5 = worldRoots[value8 + 2] + contactResultScratch[2];
        computeLiftedPanelSpan(ring, value7);
        result3 = (result3 + worldRoots[value9] + contactResultScratch[0]) / 2;
        result4 = (result4 + worldRoots[value9 + 1] + contactResultScratch[1]) / 2;
        result5 = (result5 + worldRoots[value9 + 2] + contactResultScratch[2]) / 2;
        for (let index24 = 0; index24 < thighs.length; index24++) {
          panelSampleScratch[0] = result3;
          panelSampleScratch[1] = result4;
          panelSampleScratch[2] = result5;
          measureClothThighPenetration(thighs[index24]);
          const bindPenetration2 = bindPenetrations[(thighSampleFractions.length * panelCount + index23) * 2 + index24];
          let result6 = panelSampleScratch[4] - bindPenetration2;
          if (!(result6 <= .001)) {
            for (let index25 = 0; index25 < 3; index25++) {
              panelSampleScratch[index25] = (worldRoots[value8 + index25] + worldRoots[value9 + index25]) / 2;
            }
            measureClothThighPenetration(thighs[index24]);
            result6 = Math.min(result6, result6 + bindPenetration2 - panelSampleScratch[3]);
            if (!(result6 <= .001)) {
              index22 = 1;
              if (flareLimits[index23] > 0) {
                targetAngles[index23] = Math.min(maxPanelLiftRadians, targetAngles[index23] + result6 / (1.2 * liftFrames[index23 * 8 + 3]));
              }
              if (flareLimits[value7] > 0) {
                targetAngles[value7] = Math.min(maxPanelLiftRadians, targetAngles[value7] + result6 / (1.2 * liftFrames[value7 * 8 + 3]));
              }
            }
          }
        }
      }
    }
    for (let index26 = 0; index26 < panelCount; index26++) {
      const value10 = index26 * 3;
      const value11 = index26 * 8;
      const value12 = liftFrames[value11 + 7] = liftAngles[index26] = snapLift ? targetAngles[index26] : clampBodyValue(targetAngles[index26], liftAngles[index26] - panelFallRadiansPerSecond * frameSeconds, liftAngles[index26] + panelRiseRadiansPerSecond * frameSeconds);
      const sine = Math.sin(value12);
      const cosine = Math.cos(value12);
      if (!(value12 < 1e-4)) {
        computeLiftedPanelSpan(ring, index26);
        for (let index27 = 0; index27 < 3; index27++) {
          worldTargets[value10 + index27] = worldRoots[value10 + index27] + contactResultScratch[index27];
          worldNormals[value10 + index27] = cosine * liftFrames[value11 + 4 + index27] - sine * liftFrames[value11 + index27];
        }
      }
    }
  }
  flap(ring, frameFraction, stepSeconds, inverseFrameSeconds) {
    const {
      n: panelCount,
      closed,
      o: options2,
      P: worldRoots,
      P0: previousRoots,
      T: worldTargets,
      T0: previousTargets,
      A: aimOffsets,
      N: worldNormals,
      x: positions2,
      v: velocities,
      d: displacements,
      open: flareCosSin,
      give: inwardAllowances
    } = ring;
    const {
      wind
    } = this;
    const dampingFactor2 = Math.exp(-options2.damp * stepSeconds);
    const flutterPhase = this.time * 21;
    for (let index16 = closed ? 0 : 1; index16 < panelCount; index16++) {
      const value4 = index16 * 3;
      const value5 = (index16 ? index16 - 1 : panelCount - 1) * 3;
      const value6 = worldTargets[value4] - worldTargets[value5];
      const value7 = worldTargets[value4 + 1] - worldTargets[value5 + 1];
      const value8 = worldTargets[value4 + 2] - worldTargets[value5 + 2];
      const value9 = positions2[value4] - positions2[value5];
      const value10 = positions2[value4 + 1] - positions2[value5 + 1];
      const value11 = positions2[value4 + 2] - positions2[value5 + 2];
      const value12 = (value6 * value6 + value7 * value7 + value8 * value8) * options2.wide * options2.wide;
      const value13 = value9 * value9 + value10 * value10 + value11 * value11;
      if (value13 <= value12) {
        continue;
      }
      const value14 = .5 * (1 - Math.sqrt(value12 / value13));
      const ratio = Math.max(0, ((velocities[value4] - velocities[value5]) * value9 + (velocities[value4 + 1] - velocities[value5 + 1]) * value10 + (velocities[value4 + 2] - velocities[value5 + 2]) * value11) / value13) / 2;
      positions2[value4] -= value14 * value9;
      positions2[value4 + 1] -= value14 * value10;
      positions2[value4 + 2] -= value14 * value11;
      positions2[value5] += value14 * value9;
      positions2[value5 + 1] += value14 * value10;
      positions2[value5 + 2] += value14 * value11;
      velocities[value4] -= ratio * value9;
      velocities[value4 + 1] -= ratio * value10;
      velocities[value4 + 2] -= ratio * value11;
      velocities[value5] += ratio * value9;
      velocities[value5 + 1] += ratio * value10;
      velocities[value5 + 2] += ratio * value11;
    }
    for (let index17 = 0; index17 < panelCount * 3; index17++) {
      displacements[index17] = positions2[index17] - previousTargets[index17] - (worldTargets[index17] - previousTargets[index17]) * (frameFraction - stepSeconds * inverseFrameSeconds);
    }
    for (let index18 = closed ? 0 : 1; index18 < panelCount; index18++) {
      const value15 = index18 * 3;
      const value16 = (index18 ? index18 - 1 : panelCount - 1) * 3;
      const value17 = worldNormals[value15] + worldNormals[value16];
      const value18 = worldNormals[value15 + 1] + worldNormals[value16 + 1];
      const value19 = worldNormals[value15 + 2] + worldNormals[value16 + 2];
      const ratio2 = 1 / (value17 * value17 + value18 * value18 + value19 * value19 || 1);
      const value20 = ((displacements[value15] + displacements[value16]) * value17 + (displacements[value15 + 1] + displacements[value16 + 1]) * value18 + (displacements[value15 + 2] + displacements[value16 + 2]) * value19) * .5 + Math.min(inwardAllowances[index18], inwardAllowances[index18 ? index18 - 1 : panelCount - 1]) / Math.sqrt(ratio2);
      if (value20 >= 0) {
        continue;
      }
      const value21 = value20 * ratio2;
      const minValue = Math.min(0, ((velocities[value15] + velocities[value16] - (worldTargets[value15] - previousTargets[value15] + worldTargets[value16] - previousTargets[value16]) * inverseFrameSeconds) * value17 + (velocities[value15 + 1] + velocities[value16 + 1] - (worldTargets[value15 + 1] - previousTargets[value15 + 1] + worldTargets[value16 + 1] - previousTargets[value16 + 1]) * inverseFrameSeconds) * value18 + (velocities[value15 + 2] + velocities[value16 + 2] - (worldTargets[value15 + 2] - previousTargets[value15 + 2] + worldTargets[value16 + 2] - previousTargets[value16 + 2]) * inverseFrameSeconds) * value19) * .5 * ratio2);
      for (let index19 = value15; index19 >= 0; index19 = index19 === value15 ? value16 : -1) {
        positions2[index19] -= value21 * value17;
        positions2[index19 + 1] -= value21 * value18;
        positions2[index19 + 2] -= value21 * value19;
        displacements[index19] -= value21 * value17;
        displacements[index19 + 1] -= value21 * value18;
        displacements[index19 + 2] -= value21 * value19;
        velocities[index19] -= minValue * value17;
        velocities[index19 + 1] -= minValue * value18;
        velocities[index19 + 2] -= minValue * value19;
      }
    }
    let primarySin = Math.sin(flutterPhase);
    let primaryCos = Math.cos(flutterPhase);
    let secondarySin = Math.sin(flutterPhase * .61);
    let secondaryCos = Math.cos(flutterPhase * .61);
    for (let index20 = 0; index20 < panelCount; index20++) {
      const value22 = primarySin + .6 * secondarySin;
      const value23 = primarySin * windPhaseRotations[0] + primaryCos * windPhaseRotations[1];
      const value24 = secondarySin * windPhaseRotations[2] + secondaryCos * windPhaseRotations[3];
      primaryCos = primaryCos * windPhaseRotations[0] - primarySin * windPhaseRotations[1];
      secondaryCos = secondaryCos * windPhaseRotations[2] - secondarySin * windPhaseRotations[3];
      primarySin = value23;
      secondarySin = value24;
      const value25 = index20 * 3;
      const value26 = (index20 ? index20 - 1 : closed ? panelCount - 1 : 1) * 3;
      const value27 = (index20 + 1 < panelCount ? index20 + 1 : closed ? 0 : panelCount - 2) * 3;
      const worldNormal = worldNormals[value25];
      const worldNormal2 = worldNormals[value25 + 1];
      const worldNormal3 = worldNormals[value25 + 2];
      const value28 = (worldTargets[value25] - previousTargets[value25]) * inverseFrameSeconds;
      const value29 = (worldTargets[value25 + 1] - previousTargets[value25 + 1]) * inverseFrameSeconds;
      const value30 = (worldTargets[value25 + 2] - previousTargets[value25 + 2]) * inverseFrameSeconds;
      const value31 = previousRoots[value25] + (worldRoots[value25] - previousRoots[value25]) * frameFraction;
      const value32 = previousRoots[value25 + 1] + (worldRoots[value25 + 1] - previousRoots[value25 + 1]) * frameFraction;
      const value33 = previousRoots[value25 + 2] + (worldRoots[value25 + 2] - previousRoots[value25 + 2]) * frameFraction;
      const value34 = previousTargets[value25] + (worldTargets[value25] - previousTargets[value25]) * frameFraction - value31;
      const value35 = previousTargets[value25 + 1] + (worldTargets[value25 + 1] - previousTargets[value25 + 1]) * frameFraction - value32;
      const value36 = previousTargets[value25 + 2] + (worldTargets[value25 + 2] - previousTargets[value25 + 2]) * frameFraction - value33;
      const value37 = Math.sqrt(value34 * value34 + value35 * value35 + value36 * value36) || .001;
      let result2 = velocities[value25] - wind[0];
      let result3 = velocities[value25 + 1] - wind[1];
      let result4 = velocities[value25 + 2] - wind[2];
      const magnitude = Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
      const value38 = result2 * worldNormal + result3 * worldNormal2 + result4 * worldNormal3;
      const ratio3 = (result2 * value34 + result3 * value35 + result4 * value36) / value37;
      const value39 = -options2.air * magnitude * value38 * (value38 > 0 ? 1 : .62) + .3 * options2.air * Math.min(80, magnitude * magnitude) * value22 + (ratio3 > 0 ? options2.puff * ratio3 * ratio3 : 0);
      const value40 = .2 * options2.air * magnitude;
      result2 -= value38 * worldNormal;
      result3 -= value38 * worldNormal2;
      result4 -= value38 * worldNormal3;
      let result5 = value28 + (velocities[value25] - value28) * dampingFactor2 + stepSeconds * (options2.stiff * (aimOffsets[value25] - displacements[value25]) + options2.hold * ((displacements[value26] + displacements[value27]) / 2 - displacements[value25]) + value39 * worldNormal - value40 * result2);
      let result6 = value29 + (velocities[value25 + 1] - value29) * dampingFactor2 + stepSeconds * (options2.stiff * (aimOffsets[value25 + 1] - displacements[value25 + 1]) + options2.hold * ((displacements[value26 + 1] + displacements[value27 + 1]) / 2 - displacements[value25 + 1]) + value39 * worldNormal2 - value40 * result3 - attachmentGravityMetersPerSecondSquared);
      let result7 = value30 + (velocities[value25 + 2] - value30) * dampingFactor2 + stepSeconds * (options2.stiff * (aimOffsets[value25 + 2] - displacements[value25 + 2]) + options2.hold * ((displacements[value26 + 2] + displacements[value27 + 2]) / 2 - displacements[value25 + 2]) + value39 * worldNormal3 - value40 * result4);
      let result8 = positions2[value25] + result5 * stepSeconds - value31;
      let result9 = positions2[value25 + 1] + result6 * stepSeconds - value32;
      let result10 = positions2[value25 + 2] + result7 * stepSeconds - value33;
      result5 -= value28;
      result6 -= value29;
      result7 -= value30;
      const ratio4 = (worldNormal2 * value36 - worldNormal3 * value35) / value37;
      const ratio5 = (worldNormal3 * value34 - worldNormal * value36) / value37;
      const ratio6 = (worldNormal * value35 - worldNormal2 * value34) / value37;
      const value41 = (result8 - value34) * ratio4 + (result9 - value35) * ratio5 + (result10 - value36) * ratio6;
      const value42 = options2.twist * value37;
      const value43 = (result8 - value34) * worldNormal + (result9 - value35) * worldNormal2 + (result10 - value36) * worldNormal3 + inwardAllowances[index20] - .12 * Math.min(value42, Math.abs(value41));
      if (value43 < 0) {
        result8 -= value43 * worldNormal;
        result9 -= value43 * worldNormal2;
        result10 -= value43 * worldNormal3;
        const value44 = result5 * worldNormal + result6 * worldNormal2 + result7 * worldNormal3;
        if (value44 < 0) {
          const value45 = (1 + options2.slap) * value44;
          result5 -= value45 * worldNormal;
          result6 -= value45 * worldNormal2;
          result7 -= value45 * worldNormal3;
        }
      }
      if (value41 > value42 || value41 < -value42) {
        const value46 = value41 - (value41 > 0 ? value42 : -value42);
        const value47 = result5 * ratio4 + result6 * ratio5 + result7 * ratio6;
        result8 -= value46 * ratio4;
        result9 -= value46 * ratio5;
        result10 -= value46 * ratio6;
        if (value47 * value41 > 0) {
          result5 -= value47 * ratio4;
          result6 -= value47 * ratio5;
          result7 -= value47 * ratio6;
        }
      }
      let result11 = Math.sqrt(result8 * result8 + result9 * result9 + result10 * result10) || .001;
      const ratio7 = (result8 * value34 + result9 * value35 + result10 * value36) / (result11 * value37);
      const value48 = flareCosSin[index20 * 2];
      if (ratio7 < value48) {
        let result12 = result8 / result11 - value34 / value37 * ratio7;
        let result13 = result9 / result11 - value35 / value37 * ratio7;
        let result14 = result10 / result11 - value36 / value37 * ratio7;
        const ratio8 = 1 / (Math.sqrt(result12 * result12 + result13 * result13 + result14 * result14) || 1);
        const value49 = flareCosSin[index20 * 2 + 1];
        result12 *= ratio8;
        result13 *= ratio8;
        result14 *= ratio8;
        result8 = result11 * (value34 / value37 * value48 + result12 * value49);
        result9 = result11 * (value35 / value37 * value48 + result13 * value49);
        result10 = result11 * (value36 / value37 * value48 + result14 * value49);
        const value50 = result5 * result12 + result6 * result13 + result7 * result14;
        if (value50 > 0) {
          result5 -= value50 * result12;
          result6 -= value50 * result13;
          result7 -= value50 * result14;
        }
      }
      const value51 = value37 * 1.015;
      const value52 = value37 * options2.bunch;
      if (result11 > value51 || result11 < value52) {
        const value53 = result11 > value51 ? value51 : value52;
        const ratio9 = (result5 * result8 + result6 * result9 + result7 * result10) / result11;
        result8 *= value53 / result11;
        result9 *= value53 / result11;
        result10 *= value53 / result11;
        if (ratio9 > 0 == result11 > value51) {
          result5 -= ratio9 * result8 / value53;
          result6 -= ratio9 * result9 / value53;
          result7 -= ratio9 * result10 / value53;
        }
        result11 = value53;
      }
      positions2[value25] = value31 + result8;
      positions2[value25 + 1] = value32 + result9;
      positions2[value25 + 2] = value33 + result10;
      velocities[value25] = value28 + result5;
      velocities[value25 + 1] = value29 + result6;
      velocities[value25 + 2] = value30 + result7;
    }
  }
  fold(ring) {
    const {
      n: panelCount,
      bones,
      up: upperRing,
      W: crossAndDot,
      root: bindRoots,
      tip: bindTips,
      P: worldRoots,
      B: tipTransforms,
      N: worldNormals,
      x: positions2
    } = ring;
    const worldToModel = this.home.elements;
    for (let index16 = 0; index16 < panelCount; index16++) {
      const value4 = index16 * 3;
      const value5 = index16 * 12;
      const bindRoot = bindRoots[value4];
      const bindRoot2 = bindRoots[value4 + 1];
      const bindRoot3 = bindRoots[value4 + 2];
      const value6 = bindTips[value4] - bindRoot;
      const value7 = bindTips[value4 + 1] - bindRoot2;
      const value8 = bindTips[value4 + 2] - bindRoot3;
      let result2 = tipTransforms[value5] * bindRoot + tipTransforms[value5 + 1] * bindRoot2 + tipTransforms[value5 + 2] * bindRoot3 + tipTransforms[value5 + 3];
      let result3 = tipTransforms[value5 + 4] * bindRoot + tipTransforms[value5 + 5] * bindRoot2 + tipTransforms[value5 + 6] * bindRoot3 + tipTransforms[value5 + 7];
      let result4 = tipTransforms[value5 + 8] * bindRoot + tipTransforms[value5 + 9] * bindRoot2 + tipTransforms[value5 + 10] * bindRoot3 + tipTransforms[value5 + 11];
      const minValue = Math.min(0, (result2 - worldRoots[value4]) * worldNormals[value4] + (result3 - worldRoots[value4 + 1]) * worldNormals[value4 + 1] + (result4 - worldRoots[value4 + 2]) * worldNormals[value4 + 2]);
      result2 -= minValue * worldNormals[value4];
      result3 -= minValue * worldNormals[value4 + 1];
      result4 -= minValue * worldNormals[value4 + 2];
      if (upperRing) {
        result2 = worldRoots[value4];
        result3 = worldRoots[value4 + 1];
        result4 = worldRoots[value4 + 2];
      }
      let result5 = tipTransforms[value5] * value6 + tipTransforms[value5 + 1] * value7 + tipTransforms[value5 + 2] * value8;
      let result6 = tipTransforms[value5 + 4] * value6 + tipTransforms[value5 + 5] * value7 + tipTransforms[value5 + 6] * value8;
      let result7 = tipTransforms[value5 + 8] * value6 + tipTransforms[value5 + 9] * value7 + tipTransforms[value5 + 10] * value8;
      let result8 = positions2[value4] - result2;
      let result9 = positions2[value4 + 1] - result3;
      let result10 = positions2[value4 + 2] - result4;
      const value9 = Math.sqrt(result5 * result5 + result6 * result6 + result7 * result7) || .001;
      const value10 = Math.sqrt(result8 * result8 + result9 * result9 + result10 * result10) || .001;
      const value11 = value10 / value9 - 1;
      result5 /= value9;
      result6 /= value9;
      result7 /= value9;
      result8 /= value10;
      result9 /= value10;
      result10 /= value10;
      const value12 = result5 * result8 + result6 * result9 + result7 * result10;
      const value13 = result6 * result10 - result7 * result9;
      const value14 = result7 * result8 - result5 * result10;
      const value15 = result5 * result9 - result6 * result8;
      const ratio = 1 / Math.max(.05, 1 + value12);
      crossAndDot[index16 * 4] = value13;
      crossAndDot[index16 * 4 + 1] = value14;
      crossAndDot[index16 * 4 + 2] = value15;
      crossAndDot[index16 * 4 + 3] = value12;
      const value16 = value12 + value13 * value13 * ratio + value11 * result8 * result5;
      const value17 = value13 * value14 * ratio - value15 + value11 * result8 * result6;
      const value18 = value13 * value15 * ratio + value14 + value11 * result8 * result7;
      const value19 = value13 * value14 * ratio + value15 + value11 * result9 * result5;
      const value20 = value12 + value14 * value14 * ratio + value11 * result9 * result6;
      const value21 = value14 * value15 * ratio - value13 + value11 * result9 * result7;
      const value22 = value13 * value15 * ratio - value14 + value11 * result10 * result5;
      const value23 = value14 * value15 * ratio + value13 + value11 * result10 * result6;
      const value24 = value12 + value15 * value15 * ratio + value11 * result10 * result7;
      const elements = bones[index16].matrix.elements;
      let result22 = result2;
      let result32 = result3;
      let result42 = result4;
      for (let index17 = 0; index17 < 3; index17++) {
        const tipTransform = tipTransforms[value5 + index17];
        const tipTransform2 = tipTransforms[value5 + 4 + index17];
        const tipTransform3 = tipTransforms[value5 + 8 + index17];
        const value25 = value16 * tipTransform + value17 * tipTransform2 + value18 * tipTransform3;
        const value26 = value19 * tipTransform + value20 * tipTransform2 + value21 * tipTransform3;
        const value27 = value22 * tipTransform + value23 * tipTransform2 + value24 * tipTransform3;
        const bindRoot4 = bindRoots[value4 + index17];
        elements[index17 * 4] = worldToModel[0] * value25 + worldToModel[4] * value26 + worldToModel[8] * value27;
        elements[index17 * 4 + 1] = worldToModel[1] * value25 + worldToModel[5] * value26 + worldToModel[9] * value27;
        elements[index17 * 4 + 2] = worldToModel[2] * value25 + worldToModel[6] * value26 + worldToModel[10] * value27;
        result22 -= value25 * bindRoot4;
        result32 -= value26 * bindRoot4;
        result42 -= value27 * bindRoot4;
      }
      elements[12] = worldToModel[0] * result22 + worldToModel[4] * result32 + worldToModel[8] * result42 + worldToModel[12];
      elements[13] = worldToModel[1] * result22 + worldToModel[5] * result32 + worldToModel[9] * result42 + worldToModel[13];
      elements[14] = worldToModel[2] * result22 + worldToModel[6] * result32 + worldToModel[10] * result42 + worldToModel[14];
    }
  }
  hang(strand, frameSeconds, substeps, invalidInterval) {
    const {
      go: stepData
    } = this;
    const {
      p: positions2,
      v: velocities,
      last: previousAnchor,
      len: restLengths,
      rest: restDirections,
      foot: localRoot
    } = strand;
    const segmentCount = strand.bones.length;
    const anchorWorld = strand.anchor.matrixWorld.elements;
    strandRotationScratch.setFromRotationMatrix(strand.anchor.matrixWorld);
    const rootX = anchorWorld[0] * localRoot.x + anchorWorld[4] * localRoot.y + anchorWorld[8] * localRoot.z + anchorWorld[12];
    const rootY = anchorWorld[1] * localRoot.x + anchorWorld[5] * localRoot.y + anchorWorld[9] * localRoot.z + anchorWorld[13];
    const rootZ = anchorWorld[2] * localRoot.x + anchorWorld[6] * localRoot.y + anchorWorld[10] * localRoot.z + anchorWorld[14];
    const {
      x: anchorQx,
      y: anchorQy,
      z: anchorQz,
      w: anchorQw
    } = strandRotationScratch;
    const rootDeltaX = rootX - previousAnchor[0];
    const rootDeltaY = rootY - previousAnchor[1];
    const rootDeltaZ = rootZ - previousAnchor[2];
    const jumpThreshold = maxRootSpeed * frameSeconds + .02;
    const discontinuity = invalidInterval || rootDeltaX * rootDeltaX + rootDeltaY * rootDeltaY + rootDeltaZ * rootDeltaZ > jumpThreshold * jumpThreshold;
    if (this.cold) {
      let rootX2 = rootX;
      let rootY2 = rootY;
      let rootZ2 = rootZ;
      for (let index16 = 0, index17 = 0; index17 < segmentCount; index17++, index16 += 3) {
        rotateMotionVector(anchorQx, anchorQy, anchorQz, anchorQw, restDirections[index16], restDirections[index16 + 1], restDirections[index16 + 2]);
        rootX2 += contactResultScratch[0] * restLengths[index17];
        rootY2 += contactResultScratch[1] * restLengths[index17];
        rootZ2 += contactResultScratch[2] * restLengths[index17];
        positions2[index16] = rootX2;
        positions2[index16 + 1] = rootY2;
        positions2[index16 + 2] = rootZ2;
        velocities[index16] = velocities[index16 + 1] = velocities[index16 + 2] = 0;
      }
      for (let index18 = 0; index18 < settleSteps; index18++) {
        stepData[0] = 1 / 60;
        stepData[1] = rootX;
        stepData[2] = rootY;
        stepData[3] = rootZ;
        stepData[4] = anchorQx;
        stepData[5] = anchorQy;
        stepData[6] = anchorQz;
        stepData[7] = anchorQw;
        stepData.fill(0, 8);
        this.swing(strand);
      }
    } else if (discontinuity || frameSeconds <= 0) {
      const value4 = previousAnchor[3];
      const value5 = previousAnchor[4];
      const value6 = previousAnchor[5];
      const value7 = previousAnchor[6];
      const value8 = anchorQw * -value4 + anchorQx * value7 + anchorQy * -value6 - anchorQz * -value5;
      const value9 = anchorQw * -value5 - anchorQx * -value6 + anchorQy * value7 + anchorQz * -value4;
      const value10 = anchorQw * -value6 + anchorQx * -value5 - anchorQy * -value4 + anchorQz * value7;
      const value11 = anchorQw * value7 + anchorQx * value4 + anchorQy * value5 + anchorQz * value6;
      for (let index19 = 0; index19 < segmentCount * 3; index19 += 3) {
        rotateMotionVector(value8, value9, value10, value11, positions2[index19] - previousAnchor[0], positions2[index19 + 1] - previousAnchor[1], positions2[index19 + 2] - previousAnchor[2]);
        positions2[index19] = rootX + contactResultScratch[0];
        positions2[index19 + 1] = rootY + contactResultScratch[1];
        positions2[index19 + 2] = rootZ + contactResultScratch[2];
        if (discontinuity) {
          velocities[index19] = velocities[index19 + 1] = velocities[index19 + 2] = 0;
        }
      }
    } else {
      const ratio = frameSeconds / substeps;
      const value12 = anchorQx * previousAnchor[3] + anchorQy * previousAnchor[4] + anchorQz * previousAnchor[5] + anchorQw * previousAnchor[6] < 0 ? -1 : 1;
      for (let index20 = 1; index20 <= substeps; index20++) {
        const value13 = 1 - index20 / substeps;
        let anchorQx2 = anchorQx;
        let anchorQy2 = anchorQy;
        let anchorQz2 = anchorQz;
        let anchorQw2 = anchorQw;
        if (value13 > 0) {
          anchorQx2 += (previousAnchor[3] * value12 - anchorQx) * value13;
          anchorQy2 += (previousAnchor[4] * value12 - anchorQy) * value13;
          anchorQz2 += (previousAnchor[5] * value12 - anchorQz) * value13;
          anchorQw2 += (previousAnchor[6] * value12 - anchorQw) * value13;
          const ratio2 = 1 / Math.sqrt(anchorQx2 * anchorQx2 + anchorQy2 * anchorQy2 + anchorQz2 * anchorQz2 + anchorQw2 * anchorQw2);
          anchorQx2 *= ratio2;
          anchorQy2 *= ratio2;
          anchorQz2 *= ratio2;
          anchorQw2 *= ratio2;
        }
        stepData[0] = ratio;
        stepData[1] = rootX - rootDeltaX * value13;
        stepData[2] = rootY - rootDeltaY * value13;
        stepData[3] = rootZ - rootDeltaZ * value13;
        stepData[4] = anchorQx2;
        stepData[5] = anchorQy2;
        stepData[6] = anchorQz2;
        stepData[7] = anchorQw2;
        stepData[8] = rootDeltaX / frameSeconds;
        stepData[9] = rootDeltaY / frameSeconds;
        stepData[10] = rootDeltaZ / frameSeconds;
        stepData[11] = rootDeltaX * value13;
        stepData[12] = rootDeltaY * value13;
        stepData[13] = rootDeltaZ * value13;
        this.swing(strand);
      }
    }
    previousAnchor[0] = rootX;
    previousAnchor[1] = rootY;
    previousAnchor[2] = rootZ;
    previousAnchor[3] = anchorQx;
    previousAnchor[4] = anchorQy;
    previousAnchor[5] = anchorQz;
    previousAnchor[6] = anchorQw;
  }
  swing(strand) {
    const {
      p: positions2,
      v: velocities,
      rest: restDirections,
      aim: gravityAdjustedTargets,
      len: restLengths,
      lim: limitCosSin,
      o: options2,
      room: midAndTipClearances,
      lap: thighAllowances,
      lie: planeOffsets,
      front: frontPlane,
      wall: wallNormal,
      wave: waveDirection,
      bones
    } = strand;
    const {
      world: worldSpheres,
      pt: probe,
      wind,
      go: stepData,
      flat: worldPlane
    } = this;
    const stepSeconds = stepData[0];
    const inverseStepSeconds = 1 / stepSeconds;
    const anchorVelocityX = stepData[8];
    const anchorVelocityY = stepData[9];
    const anchorVelocityZ = stepData[10];
    const remainingAnchorX = stepData[11];
    const remainingAnchorY = stepData[12];
    const remainingAnchorZ = stepData[13];
    let baseX = stepData[1];
    let baseY = stepData[2];
    let baseZ = stepData[3];
    let parentQx = stepData[4];
    let parentQy = stepData[5];
    let parentQz = stepData[6];
    let parentQw = stepData[7];
    const airDecay = Math.exp(-options2.air * stepSeconds);
    const dragDecay = Math.exp(-options2.drag * stepSeconds);
    const gravityStep = attachmentGravityMetersPerSecondSquared * options2.gravity * stepSeconds;
    const contactDecay = Math.pow(.5, stepSeconds * 60);
    const pushFraction = 1 - Math.exp(-100 * stepSeconds);
    let wallX = 0;
    let wallY = 0;
    let wallZ = 0;
    let waveX = 0;
    let waveY = 0;
    let waveZ = 0;
    let previousBaseX = baseX - anchorVelocityX * stepSeconds;
    let previousBaseY = baseY - anchorVelocityY * stepSeconds;
    let previousBaseZ = baseZ - anchorVelocityZ * stepSeconds;
    if (wallNormal) {
      rotateMotionVector(parentQx, parentQy, parentQz, parentQw, wallNormal[0], wallNormal[1], wallNormal[2]);
      wallX = contactResultScratch[0];
      wallY = contactResultScratch[1];
      wallZ = contactResultScratch[2];
    }
    if (waveDirection) {
      rotateMotionVector(parentQx, parentQy, parentQz, parentQw, waveDirection[0], waveDirection[1], waveDirection[2]);
      waveX = contactResultScratch[0];
      waveY = contactResultScratch[1];
      waveZ = contactResultScratch[2];
    }
    for (let index16 = 0, index17 = 0; index16 < bones.length; index16++, index17 += 3) {
      const restLength = restLengths[index16];
      const value4 = (index16 ? options2.stiff : options2.stiff * options2.root) * stepSeconds;
      const value5 = limitCosSin[index16 * 2];
      const value6 = limitCosSin[index16 * 2 + 1];
      const value7 = positions2[index17];
      const value8 = positions2[index17 + 1];
      const value9 = positions2[index17 + 2];
      const restDirection = restDirections[index17];
      const restDirection2 = restDirections[index17 + 1];
      const restDirection3 = restDirections[index17 + 2];
      rotateMotionVector(parentQx, parentQy, parentQz, parentQw, gravityAdjustedTargets[index17], gravityAdjustedTargets[index17 + 1], gravityAdjustedTargets[index17 + 2]);
      let result2 = anchorVelocityX + (wind[0] + (velocities[index17] - wind[0]) * airDecay - anchorVelocityX) * dragDecay + value4 * (previousBaseX + contactResultScratch[0] - value7);
      let result3 = anchorVelocityY + (wind[1] + (velocities[index17 + 1] - wind[1]) * airDecay - anchorVelocityY) * dragDecay + value4 * (previousBaseY + contactResultScratch[1] - value8) - gravityStep;
      let result4 = anchorVelocityZ + (wind[2] + (velocities[index17 + 2] - wind[2]) * airDecay - anchorVelocityZ) * dragDecay + value4 * (previousBaseZ + contactResultScratch[2] - value9);
      if (options2.firm) {
        const value10 = contactResultScratch[1] - gravityStep / value4;
        const ratio = restLength / Math.sqrt(contactResultScratch[0] * contactResultScratch[0] + value10 * value10 + contactResultScratch[2] * contactResultScratch[2]);
        const value11 = previousBaseX + contactResultScratch[0] * ratio - value7;
        const value12 = previousBaseY + value10 * ratio - value8;
        const value13 = previousBaseZ + contactResultScratch[2] * ratio - value9;
        const ratio2 = options2.firm * value4 * (value11 * value11 + value12 * value12 + value13 * value13) / (restLength * restLength);
        result2 += ratio2 * value11;
        result3 += ratio2 * value12;
        result4 += ratio2 * value13;
      }
      if (waveDirection) {
        const value14 = velocities[index17] - wind[0];
        const value15 = velocities[index17 + 1] - wind[1];
        const value16 = velocities[index17 + 2] - wind[2];
        const value17 = .6 * stepSeconds * Math.min(70, value14 * value14 + value15 * value15 + value16 * value16) * Math.sin(this.time * 17 - index16 * 2);
        result2 += value17 * waveX;
        result3 += value17 * waveY;
        result4 += value17 * waveZ;
      }
      rotateMotionVector(parentQx, parentQy, parentQz, parentQw, restDirection, restDirection2, restDirection3);
      const value18 = contactResultScratch[0];
      const value19 = contactResultScratch[1];
      const value20 = contactResultScratch[2];
      let result5 = value7 + stepSeconds * result2;
      let result6 = value8 + stepSeconds * result3;
      let result7 = value9 + stepSeconds * result4;
      let result8 = result5 - baseX;
      let result9 = result6 - baseY;
      let result10 = result7 - baseZ;
      let magnitude = Math.sqrt(result8 * result8 + result9 * result9 + result10 * result10);
      if (magnitude < 1e-6) {
        result8 = value18;
        result9 = value19;
        result10 = value20;
        magnitude = 1;
      }
      magnitude = restLength / magnitude;
      const value21 = result5 = baseX + result8 * magnitude;
      const value22 = result6 = baseY + result9 * magnitude;
      const value23 = result7 = baseZ + result10 * magnitude;
      let enabled2 = false;
      result5 += remainingAnchorX;
      result6 += remainingAnchorY;
      result7 += remainingAnchorZ;
      baseX += remainingAnchorX;
      baseY += remainingAnchorY;
      baseZ += remainingAnchorZ;
      if (!options2.free) {
        for (let index18 = 0; index18 < worldSpheres.length; index18 += 4) {
          const value24 = result5 - worldSpheres[index18];
          const value25 = result6 - worldSpheres[index18 + 1];
          const value26 = result7 - worldSpheres[index18 + 2];
          const value27 = worldSpheres[index18 + 3] + options2.radius;
          const value28 = value24 * value24 + value25 * value25 + value26 * value26;
          if (value28 < value27 * value27 && value28 > 1e-9) {
            const ratio3 = value27 / Math.sqrt(value28);
            result5 = worldSpheres[index18] + value24 * ratio3;
            result6 = worldSpheres[index18 + 1] + value25 * ratio3;
            result7 = worldSpheres[index18 + 2] + value26 * ratio3;
          }
        }
      }
      if (midAndTipClearances) {
        probe[0] = (result5 + baseX) / 2;
        probe[1] = (result6 + baseY) / 2;
        probe[2] = (result7 + baseZ) / 2;
        probe[3] = midAndTipClearances[index16 * 2];
        probe[4] = .03;
        probe[5] = 2 * stepSeconds;
        if (this.clear()) {
          result5 += (probe[0] * 2 - baseX - result5) * pushFraction;
          result6 += (probe[1] * 2 - baseY - result6) * pushFraction;
          result7 += (probe[2] * 2 - baseZ - result7) * pushFraction;
        }
        probe[0] = result5;
        probe[1] = result6;
        probe[2] = result7;
        probe[3] = midAndTipClearances[index16 * 2 + 1];
        probe[4] = 1;
        if (this.clear()) {
          result5 += (probe[0] - result5) * pushFraction;
          result6 += (probe[1] - result6) * pushFraction;
          result7 += (probe[2] - result7) * pushFraction;
          enabled2 = true;
        }
      }
      if (thighAllowances) {
        for (let index19 = 0; index19 < this.thighs.length && index19 < 2; index19++) {
          strandContactOrigin[0] = result5;
          strandContactOrigin[1] = result6;
          strandContactOrigin[2] = result7;
          strandWallDirection[0] = wallX;
          strandWallDirection[1] = wallY;
          strandWallDirection[2] = wallZ;
          strandContactOffset[0] = baseX - result5;
          strandContactOffset[1] = baseY - result6;
          strandContactOffset[2] = baseZ - result7;
          computeStrandThighContact(this.thighs[index19]);
          const value29 = contactResultScratch[3] + options2.radius - thighAllowances[index16 * 2 + index19];
          if (value29 > 0 && value29 < .3) {
            adjustStrandThighPush(this.thighs[index19], value29);
            const ratio4 = Math.min(value29 * pushFraction * smoothBodyStep(.3, .2, value29), (.4 + 1.2 * this.thighs[index19].a[10]) * stepSeconds) / Math.max(value29, Math.sqrt(contactResultScratch[0] * contactResultScratch[0] + contactResultScratch[1] * contactResultScratch[1] + contactResultScratch[2] * contactResultScratch[2]));
            result5 += contactResultScratch[0] * ratio4;
            result6 += contactResultScratch[1] * ratio4;
            result7 += contactResultScratch[2] * ratio4;
            enabled2 = true;
          }
        }
      }
      if (planeOffsets && frontPlane) {
        const value30 = result5 * worldPlane[0] + result6 * worldPlane[1] + result7 * worldPlane[2] - worldPlane[3] - options2.radius - planeOffsets[index16];
        if (value30 < 0) {
          result5 -= worldPlane[0] * value30;
          result6 -= worldPlane[1] * value30;
          result7 -= worldPlane[2] * value30;
        }
      }
      result5 -= remainingAnchorX;
      result6 -= remainingAnchorY;
      result7 -= remainingAnchorZ;
      baseX -= remainingAnchorX;
      baseY -= remainingAnchorY;
      baseZ -= remainingAnchorZ;
      if (wallNormal) {
        const value31 = (result5 - baseX - value18 * restLength) * wallX + (result6 - baseY - value19 * restLength) * wallY + (result7 - baseZ - value20 * restLength) * wallZ + options2.slack * restLength;
        if (value31 < 0) {
          result5 -= wallX * value31;
          result6 -= wallY * value31;
          result7 -= wallZ * value31;
        }
      }
      result8 = result5 - baseX;
      result9 = result6 - baseY;
      result10 = result7 - baseZ;
      magnitude = Math.sqrt(result8 * result8 + result9 * result9 + result10 * result10);
      if (magnitude < 1e-6) {
        result8 = value18;
        result9 = value19;
        result10 = value20;
        magnitude = 1;
      }
      result8 /= magnitude;
      result9 /= magnitude;
      result10 /= magnitude;
      const value32 = result8 * value18 + result9 * value19 + result10 * value20;
      if (value32 < value5) {
        let result11 = result8 - value18 * value32;
        let result12 = result9 - value19 * value32;
        let result13 = result10 - value20 * value32;
        const magnitude2 = Math.sqrt(result11 * result11 + result12 * result12 + result13 * result13);
        if (magnitude2 > 1e-6) {
          result11 /= magnitude2;
          result12 /= magnitude2;
          result13 /= magnitude2;
          result8 = value18 * value5 + result11 * value6;
          result9 = value19 * value5 + result12 * value6;
          result10 = value20 * value5 + result13 * value6;
        } else {
          result8 = value18;
          result9 = value19;
          result10 = value20;
        }
      }
      result5 = baseX + result8 * restLength;
      result6 = baseY + result9 * restLength;
      result7 = baseZ + result10 * restLength;
      result2 = (value21 - value7) * inverseStepSeconds;
      result3 = (value22 - value8) * inverseStepSeconds;
      result4 = (value23 - value9) * inverseStepSeconds;
      let result14 = result5 - value21;
      let result15 = result6 - value22;
      let result16 = result7 - value23;
      const magnitude3 = Math.sqrt(result14 * result14 + result15 * result15 + result16 * result16);
      if (magnitude3 > 1e-7) {
        result14 /= magnitude3;
        result15 /= magnitude3;
        result16 /= magnitude3;
        const value33 = (result2 - anchorVelocityX) * result14 + (result3 - anchorVelocityY) * result15 + (result4 - anchorVelocityZ) * result16;
        if (value33 < 0) {
          result2 -= value33 * result14;
          result3 -= value33 * result15;
          result4 -= value33 * result16;
        }
      }
      if (enabled2) {
        result2 = anchorVelocityX + (result2 - anchorVelocityX) * contactDecay;
        result3 = anchorVelocityY + (result3 - anchorVelocityY) * contactDecay;
        result4 = anchorVelocityZ + (result4 - anchorVelocityZ) * contactDecay;
      }
      positions2[index17] = result5;
      positions2[index17 + 1] = result6;
      positions2[index17 + 2] = result7;
      velocities[index17] = result2;
      velocities[index17 + 1] = result3;
      velocities[index17 + 2] = result4;
      rotateMotionVector(-parentQx, -parentQy, -parentQz, parentQw, result8, result9, result10);
      let result17 = restDirection2 * contactResultScratch[2] - restDirection3 * contactResultScratch[1];
      let result18 = restDirection3 * contactResultScratch[0] - restDirection * contactResultScratch[2];
      let result19 = restDirection * contactResultScratch[1] - restDirection2 * contactResultScratch[0];
      let result20 = 1 + restDirection * contactResultScratch[0] + restDirection2 * contactResultScratch[1] + restDirection3 * contactResultScratch[2];
      const magnitude4 = Math.sqrt(result17 * result17 + result18 * result18 + result19 * result19 + result20 * result20);
      if (magnitude4 > 1e-6) {
        result17 /= magnitude4;
        result18 /= magnitude4;
        result19 /= magnitude4;
        result20 /= magnitude4;
      } else {
        result17 = 1;
        result18 = result19 = result20 = 0;
      }
      const elements = bones[index16].matrix.elements;
      elements[0] = 1 - 2 * (result18 * result18 + result19 * result19);
      elements[1] = 2 * (result17 * result18 + result20 * result19);
      elements[2] = 2 * (result17 * result19 - result20 * result18);
      elements[4] = 2 * (result17 * result18 - result20 * result19);
      elements[5] = 1 - 2 * (result17 * result17 + result19 * result19);
      elements[6] = 2 * (result18 * result19 + result20 * result17);
      elements[8] = 2 * (result17 * result19 + result20 * result18);
      elements[9] = 2 * (result18 * result19 - result20 * result17);
      elements[10] = 1 - 2 * (result17 * result17 + result18 * result18);
      const value34 = parentQw * result17 + parentQx * result20 + parentQy * result19 - parentQz * result18;
      const value35 = parentQw * result18 - parentQx * result19 + parentQy * result20 + parentQz * result17;
      const value36 = parentQw * result19 + parentQx * result18 - parentQy * result17 + parentQz * result20;
      parentQw = parentQw * result20 - parentQx * result17 - parentQy * result18 - parentQz * result19;
      parentQx = value34;
      parentQy = value35;
      parentQz = value36;
      baseX = result5;
      baseY = result6;
      baseZ = result7;
      previousBaseX = value7;
      previousBaseY = value8;
      previousBaseZ = value9;
    }
  }
}
const contactResultScratch = new Float64Array(4);
// Rotate a strand direction or panel offset by a unit quaternion and write XYZ into the first three scratch slots.
function rotateMotionVector(qx, qy, qz, qw, vx, vy, vz) {
  const twiceCrossX = 2 * (qy * vz - qz * vy);
  const twiceCrossY = 2 * (qz * vx - qx * vz);
  const twiceCrossZ = 2 * (qx * vy - qy * vx);
  contactResultScratch[0] = vx + qw * twiceCrossX + qy * twiceCrossZ - qz * twiceCrossY;
  contactResultScratch[1] = vy + qw * twiceCrossY + qz * twiceCrossX - qx * twiceCrossZ;
  contactResultScratch[2] = vz + qw * twiceCrossZ + qx * twiceCrossY - qy * twiceCrossX;
}
// Pack the hip origin, unit axis toward the knee, length in metres and thigh X axis for bind and posed collision queries.
function writeThighFrame(thighMatrix, shinMatrix, frame) {
  const deltaX = shinMatrix[12] - thighMatrix[12];
  const deltaY = shinMatrix[13] - thighMatrix[13];
  const deltaZ = shinMatrix[14] - thighMatrix[14];
  const length = Math.sqrt(deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ) || 1;
  frame[0] = thighMatrix[12];
  frame[1] = thighMatrix[13];
  frame[2] = thighMatrix[14];
  frame[3] = deltaX / length;
  frame[4] = deltaY / length;
  frame[5] = deltaZ / length;
  frame[6] = length;
  frame[7] = thighMatrix[0];
  frame[8] = thighMatrix[1];
  frame[9] = thighMatrix[2];
}
const windPhaseRotations = Float64Array.of(Math.cos(2.3), Math.sin(2.3), Math.cos(4), Math.sin(4));
const strandContactOrigin = new Float64Array(3);
const strandWallDirection = new Float64Array(3);
const strandContactOffset = new Float64Array(3);
const thighSampleFractions = [.4, .7, 1];
const maxPanelLiftRadians = 2.5;
const panelRiseRadiansPerSecond = 30;
const panelFallRadiansPerSecond = 12;
// Build the unit span and perpendicular outward direction used to rotate a cloth panel away from the thighs, storing its length with a 1 mm minimum.
function preparePanelLiftFrame({
  P: worldRoots,
  T: worldTargets,
  N: worldNormals,
  E: liftFrames
}, panel) {
  const pointOffset = panel * 3;
  const frameOffset = panel * 8;
  const spanX = worldTargets[pointOffset] - worldRoots[pointOffset];
  const spanY = worldTargets[pointOffset + 1] - worldRoots[pointOffset + 1];
  const spanZ = worldTargets[pointOffset + 2] - worldRoots[pointOffset + 2];
  const length = Math.max(.001, Math.sqrt(spanX * spanX + spanY * spanY + spanZ * spanZ));
  const projectionScale = (spanX * worldNormals[pointOffset] + spanY * worldNormals[pointOffset + 1] + spanZ * worldNormals[pointOffset + 2]) / (length * length);
  const outX = worldNormals[pointOffset] - projectionScale * spanX;
  const outY = worldNormals[pointOffset + 1] - projectionScale * spanY;
  const outZ = worldNormals[pointOffset + 2] - projectionScale * spanZ;
  const outLength = Math.sqrt(outX * outX + outY * outY + outZ * outZ) || 1;
  liftFrames[frameOffset] = spanX / length;
  liftFrames[frameOffset + 1] = spanY / length;
  liftFrames[frameOffset + 2] = spanZ / length;
  liftFrames[frameOffset + 3] = length;
  liftFrames[frameOffset + 4] = outX / outLength;
  liftFrames[frameOffset + 5] = outY / outLength;
  liftFrames[frameOffset + 6] = outZ / outLength;
}
// Rotate the panel span through its lift angle and shorten it toward the bunch ratio as the angle rises from 0 to 0.9 radians.
function computeLiftedPanelSpan({
  E: liftFrames,
  o: {
    bunch: bunchRatio
  }
}, panel) {
  const frameOffset = panel * 8;
  const liftAngle = liftFrames[frameOffset + 7];
  const shortenedLength = liftFrames[frameOffset + 3] * (1 - (1 - bunchRatio) * smoothBodyStep(0, .9, liftAngle));
  const alongSpan = shortenedLength * Math.cos(liftAngle);
  const outward = shortenedLength * Math.sin(liftAngle);
  contactResultScratch[0] = alongSpan * liftFrames[frameOffset] + outward * liftFrames[frameOffset + 4];
  contactResultScratch[1] = alongSpan * liftFrames[frameOffset + 1] + outward * liftFrames[frameOffset + 5];
  contactResultScratch[2] = alongSpan * liftFrames[frameOffset + 2] + outward * liftFrames[frameOffset + 6];
}
const panelSampleScratch = new Float64Array(5);
// Measure how far a cloth sample penetrates the tapered thigh, scaling the lateral radius and fading the second depth toward zero at the hip.
function measureClothThighPenetration({
  a: frame,
  r0: hipRadius,
  r1: kneeRadius,
  wide: widthScale
}) {
  const fromHipX = panelSampleScratch[0] - frame[0];
  const fromHipY = panelSampleScratch[1] - frame[1];
  const fromHipZ = panelSampleScratch[2] - frame[2];
  const axialDistance = fromHipX * frame[3] + fromHipY * frame[4] + fromHipZ * frame[5];
  const clampedDistance = clampBodyValue(axialDistance, 0, frame[6]);
  const radialX = fromHipX - clampedDistance * frame[3];
  const radialY = fromHipY - clampedDistance * frame[4];
  const radialZ = fromHipZ - clampedDistance * frame[5];
  const lateralDistance = radialX * frame[7] + radialY * frame[8] + radialZ * frame[9];
  panelSampleScratch[3] = Math.max(0, mixBodyValue(hipRadius, kneeRadius, clampedDistance / frame[6]) - Math.sqrt(Math.max(0, radialX * radialX + radialY * radialY + radialZ * radialZ - lateralDistance * lateralDistance * (1 - 1 / (widthScale * widthScale)))));
  panelSampleScratch[4] = panelSampleScratch[3] * smoothBodyStep(0, .6 * hipRadius, axialDistance);
}
// Project the biased strand wall direction onto the thigh cross section and store a signed push distance that fades near the hip and beyond the knee, using -1 for a degenerate direction.
function computeStrandThighContact({
  a: frame,
  r0: hipRadius,
  r1: kneeRadius
}) {
  const axisX = frame[3];
  const axisY = frame[4];
  const axisZ = frame[5];
  const wallDotAxis = strandWallDirection[0] * axisX + strandWallDirection[1] * axisY + strandWallDirection[2] * axisZ;
  const segmentBias = 1.25 * Math.max(0, wallDotAxis);
  const biasedX = strandWallDirection[0] + segmentBias * strandContactOffset[0];
  const biasedY = strandWallDirection[1] + segmentBias * strandContactOffset[1];
  const biasedZ = strandWallDirection[2] + segmentBias * strandContactOffset[2];
  const axialComponent = biasedX * axisX + biasedY * axisY + biasedZ * axisZ;
  const projectedX = biasedX - axialComponent * axisX;
  const projectedY = biasedY - axialComponent * axisY;
  const projectedZ = biasedZ - axialComponent * axisZ;
  const projectedLength = Math.sqrt(projectedX * projectedX + projectedY * projectedY + projectedZ * projectedZ);
  if (projectedLength < .2) {
    contactResultScratch[3] = -1;
    return;
  }
  contactResultScratch[0] = projectedX / projectedLength;
  contactResultScratch[1] = projectedY / projectedLength;
  contactResultScratch[2] = projectedZ / projectedLength;
  const fromHipX = strandContactOrigin[0] - frame[0];
  const fromHipY = strandContactOrigin[1] - frame[1];
  const fromHipZ = strandContactOrigin[2] - frame[2];
  const axialDistance = fromHipX * axisX + fromHipY * axisY + fromHipZ * axisZ;
  const distanceAlongPush = fromHipX * contactResultScratch[0] + fromHipY * contactResultScratch[1] + fromHipZ * contactResultScratch[2];
  const thighFraction = axialDistance / frame[6];
  const radius = mixBodyValue(hipRadius, kneeRadius, clampBodyValue(thighFraction, 0, 1));
  contactResultScratch[3] = (Math.sqrt(Math.max(0, radius * radius - Math.max(0, fromHipX * fromHipX + fromHipY * fromHipY + fromHipZ * fromHipZ - axialDistance * axialDistance - distanceAlongPush * distanceAlongPush))) - distanceAlongPush) * smoothBodyStep(0, .6 * hipRadius, axialDistance) * smoothBodyStep(1.25, 1, thighFraction);
}
// Add a sideways correction from the segment base when the strand wall points down the thigh, preserving the requested push along the contact direction.
function adjustStrandThighPush({
  a: frame,
  r0: hipRadius
}, penetration2) {
  const baseFromHipX = strandContactOrigin[0] + strandContactOffset[0] - frame[0];
  const baseFromHipY = strandContactOrigin[1] + strandContactOffset[1] - frame[1];
  const baseFromHipZ = strandContactOrigin[2] + strandContactOffset[2] - frame[2];
  const axialDistance = baseFromHipX * frame[3] + baseFromHipY * frame[4] + baseFromHipZ * frame[5];
  const radialScale = 1.6 * penetration2 / hipRadius * smoothBodyStep(.4, .8, strandWallDirection[0] * frame[3] + strandWallDirection[1] * frame[4] + strandWallDirection[2] * frame[5]);
  const pushScale = penetration2 - radialScale * (baseFromHipX * contactResultScratch[0] + baseFromHipY * contactResultScratch[1] + baseFromHipZ * contactResultScratch[2]);
  contactResultScratch[0] = contactResultScratch[0] * pushScale + radialScale * (baseFromHipX - axialDistance * frame[3]);
  contactResultScratch[1] = contactResultScratch[1] * pushScale + radialScale * (baseFromHipY - axialDistance * frame[4]);
  contactResultScratch[2] = contactResultScratch[2] * pushScale + radialScale * (baseFromHipZ - axialDistance * frame[5]);
}
// Transform a model-space direction into a unit vector in the bone’s bind frame for gravity, wall or wave constraints.
function toBoneBindDirection(direction, bindMatrix) {
  const localDirection = new Vector3(direction[0], direction[1], direction[2]).transformDirection(bindMatrix.clone().invert());
  return [localDirection.x, localDirection.y, localDirection.z];
}

export { AttachmentDynamics, TorsoCollisionShell }
