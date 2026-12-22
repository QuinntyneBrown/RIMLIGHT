// Seeded state, descriptors, snapshots and athlete normalization. See issues 021, 022.

import { shoeHeightMeters } from '../catalog/lookups.js'
import { aiMemoryLength, athleteActions, athleteCount, attackSign, ballModes, ballRadius, matchPhases, teamOf, teamSize } from '../catalog/rules.js'

// Derive joint offsets, limb lengths and standing reach in metres from body proportions so the rig, tip-off selection and simulation use the same measurements.
function measureAthlete(body) {
  const height = body.height;
  const standingHeight = height + shoeHeightMeters;
  const hipJointY = shoeHeightMeters + .505 * height * body.legs;
  const hipDrop = .028 * height;
  const hipsY = hipJointY + hipDrop;
  const ankleHeight = shoeHeightMeters + .043 * height;
  const legLength = hipJointY - ankleHeight;
  const thighLength = legLength * .505;
  const shinLength = legLength - thighLength;
  const hipsToNeck = shoeHeightMeters + .828 * height - hipsY;
  const spineLength = hipsToNeck * .17;
  const chestLength = hipsToNeck * .33;
  const neckLength = hipsToNeck - spineLength - chestLength;
  const headOffsetY = .04 * height;
  const headHeight = .132 * height * body.head;
  const shoulderHalfWidth = .116 * height * body.shoulders;
  const shoulderY = shoeHeightMeters + .797 * height;
  const clavicleOffsetX = .018 * height;
  const clavicleOffsetY = shoulderY - (hipsY + spineLength + chestLength);
  const clavicleLength = shoulderHalfWidth - clavicleOffsetX;
  const upperArmLength = .168 * height * body.arms;
  const forearmLength = .15 * height * body.arms;
  const palmLength = .052 * height * body.arms;
  const fingerLength = .058 * height * body.arms;
  const standingReach = shoulderY + .035 * height + upperArmLength + forearmLength + palmLength + fingerLength * .9;
  const footLength = .165 * height;
  return {
    H: standingHeight,
    hipsY,
    hipHalf: .052 * height * body.hips,
    hipDrop,
    thigh: thighLength,
    shin: shinLength,
    ankleH: ankleHeight,
    toeFwd: footLength * .5,
    toeDrop: ankleHeight - shoeHeightMeters - .012 * height,
    footLen: footLength,
    spine: spineLength,
    chest: chestLength,
    neck: neckLength,
    head: headOffsetY,
    headH: headHeight,
    clavX: clavicleOffsetX,
    clavY: clavicleOffsetY,
    clavZ: 0,
    clavLen: clavicleLength,
    shoulderHalf: shoulderHalfWidth,
    shoulderY,
    upperArm: upperArmLength,
    foreArm: forearmLength,
    palm: palmLength,
    fingers: fingerLength,
    reach: standingReach
  };
}
// Subtract 40 percent of finger length from standing reach to get the base shot release height in metres before adding any jump.
const gripHeight = dimensions => dimensions.reach - dimensions.fingers * .4;
// Give each roster index full turbo, no action or controlling slot, empty input history and a separate array of 16 zeroes for CPU decisions.
const createAthleteState = athleteIndex => ({
  id: athleteIndex,
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: 0,
  turbo: 1,
  sprinting: false,
  stance: false,
  act: athleteActions.None,
  actT: 0,
  actDur: 0,
  actVar: 0,
  actDir: 0,
  actK: 0,
  actSeq: 0,
  big: 0,
  hand: -1,
  dribble: 0,
  sx: 0,
  sy: 0,
  sz: 0,
  tx: 0,
  ty: 0,
  tz: 0,
  stun: 0,
  cdSteal: 0,
  cdShove: 0,
  cdTrick: 0,
  sinceCatch: 0,
  chain: 0,
  lastTrick: -1,
  heat: 0,
  slot: -1,
  ai: new Array(aiMemoryLength).fill(0),
  prev: 0,
  buf: 0,
  bufT: 0,
  bufX: 0,
  bufZ: 0,
  call: 0,
  rest: 0,
  perkT: 0,
  shown: -1
});
// Allocate a fresh box score with all twelve counters and the style total at zero for each athlete.
const createStatLine = () => ({
  pts: 0,
  fgm: 0,
  fga: 0,
  twom: 0,
  twoa: 0,
  dunks: 0,
  ast: 0,
  reb: 0,
  stl: 0,
  blk: 0,
  tov: 0,
  ankles: 0,
  style: 0
});
// Allocate the 0–0 intro state with a dead, unowned ball, five separate team arrays, six athlete records with individual stats and one live, unready slot with neutral input per participant.
function createEmptyState(slotCount) {
  return {
    tick: 0,
    time: 0,
    rng: 0,
    phase: matchPhases.Intro,
    phaseT: 0,
    poss: 0,
    score: [0, 0],
    volt: [0, 0],
    charge: [0, 0],
    lightsTeam: -1,
    lightsT: 0,
    powTeam: -1,
    powKind: 0,
    powT: 0,
    pick: [0, 0],
    shotClock: 0,
    slow: 1,
    slowT: 0,
    scorer: -1,
    assister: -1,
    lastPoints: 0,
    winner: -1,
    run: [0, 0],
    athletes: Array.from({
      length: athleteCount
    }, (first, second) => createAthleteState(second)),
    ball: {
      mode: ballModes.Dead,
      owner: -1,
      x: 0,
      y: ballRadius,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      last: -1,
      from: -1,
      to: -1,
      t: 0,
      dur: 0,
      worth: 0,
      willScore: false,
      quality: 0,
      hoop: 0,
      seq: 0,
      hits: 0,
      feed: -1,
      crowd: 1
    },
    slots: Array.from({
      length: slotCount
    }, () => ({
      athlete: 0,
      prev: 0,
      mx: 0,
      mz: 0,
      ax: 0,
      az: 0,
      buttons: 0,
      live: 1,
      ready: 0
    })),
    stats: Array.from({
      length: athleteCount
    }, createStatLine),
    rush: 0,
    play: 0
  };
}
const roundedClamp = (min, max) => value => value < min ? min : value > max ? max : Math.round(value) || 0;
const unsignedByte = {
  size: 1,
  snap: roundedClamp(0, 255),
  put: (x, y, z) => x.setUint8(y, z),
  get: (first, second) => first.getUint8(second)
};
const signedByte = {
  size: 1,
  snap: roundedClamp(-128, 127),
  put: (x, y, z) => x.setInt8(y, z),
  get: (first, second) => first.getInt8(second)
};
const unsignedShort = {
  size: 2,
  snap: roundedClamp(0, 65535),
  put: (x, y, z) => x.setUint16(y, z, true),
  get: (first, second) => first.getUint16(second, true)
};
const unsignedInt = {
  size: 4,
  snap: value => value >>> 0,
  put: (x, y, z) => x.setUint32(y, z, true),
  get: (first, second) => first.getUint32(second, true)
};
const float32 = {
  size: 4,
  snap: value => Math.fround(value) || 0,
  put: (x, y, z) => x.setFloat32(y, z, true),
  get: (first, second) => first.getFloat32(second, true)
};
const float64 = {
  size: 8,
  snap: value => value,
  put: (x, y, z) => x.setFloat64(y, z, true),
  get: (first, second) => first.getFloat64(second, true)
};
const fixedPoint = (x, y, z) => {
  const callback = roundedClamp(y, z);
  return {
    size: 2,
    snap: value => callback(value * x) / x || 0,
    put: (x2, y2, z2) => y < 0 ? x2.setInt16(y2, Math.round(z2 * x), true) : x2.setUint16(y2, Math.round(z2 * x), true),
    get: (first, second) => (y < 0 ? first.getInt16(second, true) : first.getUint16(second, true)) / x
  };
};
const unitFixed15 = fixedPoint(32768, 0, 32768);
const unsignedFixed14 = fixedPoint(16384, 0, 65535);
const signedFixed13 = fixedPoint(8192, -32768, 32767);
const unsignedFixed10 = fixedPoint(1024, 0, 65535);
const signedFixed11 = fixedPoint(2048, -32768, 32767);
const signedFixed8 = fixedPoint(256, -32768, 32767);
const signedUnitByte = {
  size: 1,
  snap: value => roundedClamp(-127, 127)(value * 127) / 127 || 0,
  put: (x, y, z) => x.setInt8(y, Math.round(z * 127)),
  get: (first, second) => first.getInt8(second) / 127
};
const booleanFields = new Set(["sprinting", "stance", "willScore"]);
const fieldEntries = value => Object.entries(value);
// Lay out 53 bytes in order for tick, time, rng, phase, phaseT, poss, lightsTeam, lightsT, powTeam, powKind, powT, shotClock, slow, slowT, scorer, assister, lastPoints, winner, rush and play, preserving float64 seconds for time and unsigned 32-bit tick and rng.
const matchFields = fieldEntries({
  tick: unsignedInt,
  time: float64,
  rng: unsignedInt,
  phase: unsignedByte,
  phaseT: float32,
  poss: unsignedByte,
  lightsTeam: signedByte,
  lightsT: float32,
  powTeam: signedByte,
  powKind: unsignedByte,
  powT: float32,
  shotClock: float32,
  slow: float32,
  slowT: float32,
  scorer: signedByte,
  assister: signedByte,
  lastPoints: unsignedByte,
  winner: signedByte,
  rush: unsignedFixed14,
  play: unsignedShort
});
// Store score, volt, charge, run and pick in that order, writing team 0 then team 1 for each field across 26 bytes.
const teamFields = fieldEntries({
  score: unsignedShort,
  volt: float32,
  charge: float32,
  run: unsignedShort,
  pick: unsignedByte
});
// Store all 45 scalar fields from id through shown in 93 bytes, including motion, turbo, flags, action, timers, slot, previous buttons (prev) and buffered input (buf, bufT, bufX, bufZ), then store the ai array separately as 16 float32 values.
const athleteFields = fieldEntries({
  id: unsignedByte,
  x: float32,
  y: float32,
  z: float32,
  vx: float32,
  vy: float32,
  vz: float32,
  yaw: float32,
  turbo: unitFixed15,
  sprinting: unsignedByte,
  stance: unsignedByte,
  act: unsignedByte,
  actT: float32,
  actDur: unsignedFixed14,
  actVar: unsignedByte,
  actDir: signedByte,
  actK: signedFixed13,
  actSeq: unsignedShort,
  big: unitFixed15,
  hand: signedByte,
  dribble: unitFixed15,
  sx: signedFixed11,
  sy: signedFixed11,
  sz: signedFixed11,
  tx: signedFixed11,
  ty: signedFixed11,
  tz: signedFixed11,
  stun: unsignedFixed14,
  cdSteal: unsignedFixed14,
  cdShove: unsignedFixed14,
  cdTrick: unsignedFixed14,
  sinceCatch: unsignedFixed10,
  chain: unsignedByte,
  lastTrick: signedByte,
  heat: signedFixed8,
  slot: signedByte,
  prev: unsignedShort,
  buf: unsignedShort,
  bufT: unsignedFixed14,
  bufX: signedUnitByte,
  bufZ: signedUnitByte,
  call: signedFixed13,
  rest: unsignedFixed14,
  perkT: unsignedFixed10,
  shown: signedByte
});
// Store mode, owner, x, y, z, vx, vy, vz, last, from, to, t, dur, worth, willScore, quality, hoop, seq, hits, feed and crowd in 50 bytes, retaining signed athlete references and a byte for the willScore flag.
const ballFields = fieldEntries({
  mode: unsignedByte,
  owner: signedByte,
  x: float32,
  y: float32,
  z: float32,
  vx: float32,
  vy: float32,
  vz: float32,
  last: signedByte,
  from: signedByte,
  to: signedByte,
  t: float32,
  dur: float32,
  worth: unsignedByte,
  willScore: unsignedByte,
  quality: float32,
  hoop: signedByte,
  seq: unsignedShort,
  hits: unsignedByte,
  feed: signedByte,
  crowd: unitFixed15
});
// Pack each slot into 11 bytes in order of athlete, prev, mx, mz, ax, az, buttons, live and ready, with 16-bit previous and current button masks and signed axes in steps of 1/127.
const slotFields = fieldEntries({
  athlete: unsignedByte,
  prev: unsignedShort,
  mx: signedUnitByte,
  mz: signedUnitByte,
  ax: signedUnitByte,
  az: signedUnitByte,
  buttons: unsignedShort,
  live: unsignedByte,
  ready: unsignedByte
});
// Follow each athlete’s AI memory with 12 unsigned 16-bit counters (pts, fgm, fga, twom, twoa, dunks, ast, reb, stl, blk, tov, ankles) and a float32 style total for 28 bytes of stats.
const statFields = fieldEntries({
  pts: unsignedShort,
  fgm: unsignedShort,
  fga: unsignedShort,
  twom: unsignedShort,
  twoa: unsignedShort,
  dunks: unsignedShort,
  ast: unsignedShort,
  reb: unsignedShort,
  stl: unsignedShort,
  blk: unsignedShort,
  tov: unsignedShort,
  ankles: unsignedShort,
  style: float32
});
const byteLengthOfFields = fields => fields.reduce((first, [, collection]) => first + collection.size, 0);
const snapshotVersion = 2;
const snapshotHeaderBytes = 2;
const fixedSnapshotBytes = snapshotHeaderBytes + byteLengthOfFields(matchFields) + byteLengthOfFields(teamFields) * 2 + (byteLengthOfFields(athleteFields) + aiMemoryLength * float32.size + byteLengthOfFields(statFields)) * athleteCount + byteLengthOfFields(ballFields);
const snapshotBytes = slotCount => fixedSnapshotBytes + byteLengthOfFields(slotFields) * slotCount;
const asRecord = record => record;
function snapFields(record, fields) {
  let result = 0;
  for (let index = 0; index < fields.length; index++) {
    const value = fields[index][0];
    const value2 = record[value];
    if (typeof value2 == "number") {
      if (value2 - value2 !== 0) {
        record[value] = 0;
        result++;
      } else {
        record[value] = fields[index][1].snap(value2);
      }
    }
  }
  return result;
}
// Quantize numbers in place across match scalars, ball, team arrays, each athlete with stats and float32 AI memory, then slots, returning the number of nonfinite inputs replaced with zero.
function snapState(state) {
  let nonFiniteCount = snapFields(asRecord(state), matchFields) + snapFields(asRecord(state.ball), ballFields);
  for (let index = 0; index < teamFields.length; index++) {
    const [teamField, teamField2] = teamFields[index];
    const value = state[teamField];
    for (let index2 = 0; index2 < 2; index2++) {
      if (value[index2] - value[index2] !== 0) {
        value[index2] = 0;
        nonFiniteCount++;
      } else {
        value[index2] = teamField2.snap(value[index2]);
      }
    }
  }
  for (let index3 = 0; index3 < athleteCount; index3++) {
    const athlete = state.athletes[index3];
    nonFiniteCount += snapFields(asRecord(athlete), athleteFields) + snapFields(asRecord(state.stats[index3]), statFields);
    const ai = athlete.ai;
    for (let index4 = 0; index4 < aiMemoryLength; index4++) {
      if (ai[index4] - ai[index4] !== 0) {
        ai[index4] = 0;
        nonFiniteCount++;
      } else {
        ai[index4] = Math.fround(ai[index4]);
      }
    }
  }
  for (let index5 = 0; index5 < state.slots.length; index5++) {
    nonFiniteCount += snapFields(asRecord(state.slots[index5]), slotFields);
  }
  return nonFiniteCount;
}
function copyFields(source, target, fields) {
  for (let index = 0; index < fields.length; index++) {
    const value = fields[index][0];
    target[value] = source[value];
  }
}
// Copy declared fields, team values and AI entries without rounding into a fresh or reusable state, retaining the destination’s nested records except for replacing its slots when counts differ.
function copyState(source, target) {
  const current = source;
  const result = target ?? createEmptyState(current.slots.length);
  copyFields(asRecord(current), asRecord(result), matchFields);
  copyFields(asRecord(current.ball), asRecord(result.ball), ballFields);
  for (let index = 0; index < 2; index++) {
    result.score[index] = current.score[index];
    result.volt[index] = current.volt[index];
    result.charge[index] = current.charge[index];
    result.run[index] = current.run[index];
    result.pick[index] = current.pick[index];
  }
  for (let index2 = 0; index2 < athleteCount; index2++) {
    const athlete = current.athletes[index2];
    const athlete2 = result.athletes[index2];
    copyFields(asRecord(athlete), asRecord(athlete2), athleteFields);
    for (let index3 = 0; index3 < aiMemoryLength; index3++) {
      athlete2.ai[index3] = athlete.ai[index3];
    }
    copyFields(asRecord(current.stats[index2]), asRecord(result.stats[index2]), statFields);
  }
  if (result.slots.length !== current.slots.length) {
    result.slots = createEmptyState(current.slots.length).slots;
  }
  for (let index4 = 0; index4 < current.slots.length; index4++) {
    copyFields(asRecord(current.slots[index4]), asRecord(result.slots[index4]), slotFields);
  }
  return result;
}
// Walk the descriptors in wire order, coerce each field to a number, quantize it with its codec and return the byte offset after the last write.
function writeFields(view, offset, record, descriptors) {
  for (let index = 0; index < descriptors.length; index++) {
    const [descriptor, collection] = descriptors[index];
    collection.put(view, offset, collection.snap(+record[descriptor]));
    offset += collection.size;
  }
  return offset;
}
// Read fields into the destination in descriptor order, convert only sprinting, stance and willScore to booleans and return the next byte offset.
function readFields(view, offset, record, descriptors) {
  for (let index = 0; index < descriptors.length; index++) {
    const [descriptor, lookup] = descriptors[index];
    const value = lookup.get(view, offset);
    record[descriptor] = booleanFields.has(descriptor) ? value !== 0 : value;
    offset += lookup.size;
  }
  return offset;
}
// Write version 2 and slot count, match fields, both teams per field (score, volt, charge, run, pick), the ball, each athlete with 16 little-endian float32 AI values and stats, then the slots.
function encodeSnapshot(state) {
  const sourceState = state;
  const bytes = new Uint8Array(snapshotBytes(sourceState.slots.length));
  const view = new DataView(bytes.buffer);
  view.setUint8(0, snapshotVersion);
  view.setUint8(1, sourceState.slots.length);
  let byteOffset = writeFields(view, snapshotHeaderBytes, asRecord(sourceState), matchFields);
  for (const [teamField, teamField2] of teamFields) {
    const value = sourceState[teamField];
    for (let index = 0; index < 2; index++) {
      teamField2.put(view, byteOffset, teamField2.snap(value[index]));
      byteOffset += teamField2.size;
    }
  }
  byteOffset = writeFields(view, byteOffset, asRecord(sourceState.ball), ballFields);
  for (let index2 = 0; index2 < athleteCount; index2++) {
    byteOffset = writeFields(view, byteOffset, asRecord(sourceState.athletes[index2]), athleteFields);
    for (let index3 = 0; index3 < aiMemoryLength; index3++) {
      view.setFloat32(byteOffset, sourceState.athletes[index2].ai[index3], true);
      byteOffset += 4;
    }
    byteOffset = writeFields(view, byteOffset, asRecord(sourceState.stats[index2]), statFields);
  }
  for (const slot of sourceState.slots) {
    byteOffset = writeFields(view, byteOffset, asRecord(slot), slotFields);
  }
  return bytes;
}
// Throw on a bad version or length (1,241 bytes plus 11 per slot) before restoring a fresh or supplied state, replacing the destination slots if their count differs.
function decodeSnapshot(buffer, target) {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const slotCount = buffer.length >= snapshotHeaderBytes ? view.getUint8(1) : -1;
  if (slotCount < 0 || view.getUint8(0) !== snapshotVersion || buffer.length !== snapshotBytes(slotCount)) {
    throw new Error(`Not a match snapshot (${buffer.length} bytes)`);
  }
  const state = target ?? createEmptyState(slotCount);
  if (state.slots.length !== slotCount) {
    state.slots = createEmptyState(slotCount).slots;
  }
  let byteOffset = readFields(view, snapshotHeaderBytes, asRecord(state), matchFields);
  for (const [teamField, teamField2] of teamFields) {
    const value = state[teamField];
    for (let index = 0; index < 2; index++) {
      value[index] = teamField2.get(view, byteOffset);
      byteOffset += teamField2.size;
    }
  }
  byteOffset = readFields(view, byteOffset, asRecord(state.ball), ballFields);
  for (let index2 = 0; index2 < athleteCount; index2++) {
    byteOffset = readFields(view, byteOffset, asRecord(state.athletes[index2]), athleteFields);
    for (let index3 = 0; index3 < aiMemoryLength; index3++) {
      state.athletes[index2].ai[index3] = view.getFloat32(byteOffset, true);
      byteOffset += 4;
    }
    byteOffset = readFields(view, byteOffset, asRecord(state.stats[index2]), statFields);
  }
  for (const slot of state.slots) {
    byteOffset = readFields(view, byteOffset, asRecord(slot), slotFields);
  }
  return state;
}
function tallestReachIndex(config, team) {
  let result = team * teamSize;
  let result2 = -1;
  for (let index = team * teamSize; index < (team + 1) * teamSize; index++) {
    const reach = measureAthlete(config.athletes[index].body).reach;
    if (reach > result2) {
      result2 = reach;
      result = index;
    }
  }
  return result;
}
const tipoffPositions = [[-.62, 0], [-3.4, 2.5], [-3.9, -2.7]];
// Set rng to the unsigned seed without drawing, apply startVolt only for lightsOut, suppress the practice shot clock, mirror the formations with the highest-reach athletes at center, give a lone unlocked slot its own team’s jumper when its assignment belongs to that team, then quantize the state.
function createMatchState(config) {
  const state = createEmptyState(config.slots.length);
  state.rng = config.seed >>> 0;
  state.volt[0] = state.volt[1] = config.rules.lightsOut ? config.mods.startVolt : 0;
  state.shotClock = config.rules.practice ? 0 : config.rules.shotClock;
  for (let index = 0; index < 2; index++) {
    const value = attackSign(index);
    const value2 = tallestReachIndex(config, index);
    let result = 1;
    for (let index2 = index * teamSize; index2 < (index + 1) * teamSize; index2++) {
      const [tipoffPosition, tipoffPosition2] = tipoffPositions[index2 === value2 ? 0 : result++];
      const point = state.athletes[index2];
      point.x = tipoffPosition * value;
      point.z = tipoffPosition2 * value;
      point.yaw = value * Math.PI * .5;
      point.hand = config.athletes[index2].hand === "L" ? 1 : -1;
      point.sinceCatch = 9;
    }
  }
  config.slots.forEach((item, slot) => {
    const value3 = config.slots.filter(item2 => item2.team === item.team).length === 1 && !item.lock && teamOf(item.athlete) === item.team ? tallestReachIndex(config, item.team) : item.athlete;
    state.slots[slot].athlete = value3;
    state.athletes[value3].slot = slot;
  });
  snapState(state);
  return state;
}

export { copyState, createMatchState, decodeSnapshot, encodeSnapshot, gripHeight, measureAthlete, snapState }
