// Event, state and input packet formats. See issues 116.

import { roomEventCodes, snapshotPacketTag } from './format.js'
import { clamp, hashText } from '../../match/math.js'
import { commandBytes, readCommand, writeCommand } from '../../match/commands.js'

const roomEventTypes = Object.keys(roomEventCodes);
const roomEventIds = new Map(roomEventTypes.map((item, index) => [item, index]));
// If events exceed the byte budget or 255 records, reserve space for the newest events outside this set and prepend the newest events from this set that fit.
const lowPriorityEvents = new Set(["step", "squeak", "dribble", "land", "jump", "bounce", "fence", "callBall", "heat"]);
// Each 18-byte event stores the type index in declaration order, age in ticks, a+1 and b+1 in the high and low nibbles, int16 x, y and z in thousandths, float32 v, int8 k and a uint32 key hash, with multibyte fields little-endian.
const eventRecordBytes = 18;
const eventUnitsPerMetre = 1e3;
// Hash the original event key to the same unsigned 32-bit value for local predictions and snapshot confirmations so the receiver can match events without the original string.
const hashEventKey = eventKey => hashText(eventKey);
const clampInt16 = value => clamp(Math.round(value), -32768, 32767);
// Write tag 83, held, match, epoch and uint32 tick, then echoes (index, uint16 stamp and hold in ms, int16 last and at tick offsets, int8 margin in ticks), future input groups and events each prefixed by a uint8 count, then a uint16 length and state bytes.
function encodeSnapshotPacket(snapshot, maxPacketBytes = 1 / 0) {
  let bytesWithoutEvents = 9 + snapshot.echoes.length * 10 + 1 + 1 + 2 + snapshot.state.length;
  for (const item of snapshot.ahead) {
    bytesWithoutEvents += 1 + item.frames.length * commandBytes;
  }
  const eventCapacity = Math.min(255, Math.max(0, Math.floor((maxPacketBytes - bytesWithoutEvents) / eventRecordBytes)));
  let eventsToWrite = snapshot.events;
  if (eventsToWrite.length > eventCapacity) {
    const values = eventsToWrite.filter(event => !lowPriorityEvents.has(event.type));
    const values2 = eventsToWrite.filter(event => lowPriorityEvents.has(event.type));
    eventsToWrite = values.length >= eventCapacity ? values.slice(values.length - eventCapacity) : [...values2.slice(values2.length - (eventCapacity - values.length)), ...values];
  }
  const bytes = new Uint8Array(bytesWithoutEvents + eventsToWrite.length * eventRecordBytes);
  const view = new DataView(bytes.buffer);
  view.setUint8(0, snapshotPacketTag);
  view.setUint8(1, snapshot.held ? 1 : 0);
  view.setUint8(2, snapshot.match & 255);
  view.setUint8(3, snapshot.epoch & 255);
  view.setUint32(4, snapshot.tick, true);
  let byteOffset = 8;
  view.setUint8(byteOffset++, snapshot.echoes.length);
  for (const echoe of snapshot.echoes) {
    view.setUint8(byteOffset, echoe.index);
    view.setUint16(byteOffset + 1, echoe.stamp & 65535, true);
    view.setUint16(byteOffset + 3, clamp(Math.round(echoe.hold), 0, 65535), true);
    view.setInt16(byteOffset + 5, clampInt16(echoe.last - snapshot.tick), true);
    view.setInt16(byteOffset + 7, clampInt16(echoe.at - snapshot.tick), true);
    view.setInt8(byteOffset + 9, clamp(echoe.margin, -127, 127));
    byteOffset += 10;
  }
  view.setUint8(byteOffset++, snapshot.ahead.length);
  for (const item2 of snapshot.ahead) {
    view.setUint8(byteOffset++, item2.slot & 15 | item2.frames.length << 4);
    for (const frame of item2.frames) {
      writeCommand(frame, view, byteOffset);
      byteOffset += commandBytes;
    }
  }
  view.setUint8(byteOffset++, eventsToWrite.length);
  for (const item3 of eventsToWrite) {
    view.setUint8(byteOffset, roomEventIds.get(item3.type) ?? 255);
    view.setUint8(byteOffset + 1, clamp(snapshot.tick - item3.tick, 0, 255));
    view.setUint8(byteOffset + 2, clamp(item3.a + 1, 0, 15) << 4 | clamp(item3.b + 1, 0, 15));
    view.setInt16(byteOffset + 3, clampInt16(item3.x * eventUnitsPerMetre), true);
    view.setInt16(byteOffset + 5, clampInt16(item3.y * eventUnitsPerMetre), true);
    view.setInt16(byteOffset + 7, clampInt16(item3.z * eventUnitsPerMetre), true);
    view.setFloat32(byteOffset + 9, Number.isFinite(item3.v) ? item3.v : 0, true);
    view.setInt8(byteOffset + 13, clamp(Math.round(item3.k), -128, 127));
    view.setUint32(byteOffset + 14, hashEventKey(item3.key), true);
    byteOffset += eventRecordBytes;
  }
  view.setUint16(byteOffset, snapshot.state.length, true);
  bytes.set(snapshot.state, byteOffset + 2);
  return bytes;
}
// Restore echo ticks, split each future input header into a high count nibble and a low slot nibble, reconstruct events and return a state byte view, or return null for bad framing, unknown event types or nonfinite event values.
function decodeSnapshotPacket(bytes) {
  const byteLength = bytes.length;
  if (byteLength < 13 || bytes[0] !== snapshotPacketTag) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, byteLength);
  const tick = view.getUint32(4, true);
  let byteOffset = 8;
  const echoes = [];
  const echoCount = view.getUint8(byteOffset++);
  if (byteOffset + echoCount * 10 + 2 > byteLength) {
    return null;
  }
  for (let index = 0; index < echoCount; index++, byteOffset += 10) {
    echoes.push({
      index: view.getUint8(byteOffset),
      stamp: view.getUint16(byteOffset + 1, true),
      hold: view.getUint16(byteOffset + 3, true),
      last: tick + view.getInt16(byteOffset + 5, true),
      at: tick + view.getInt16(byteOffset + 7, true),
      margin: view.getInt8(byteOffset + 9)
    });
  }
  const ahead = [];
  const aheadCount = view.getUint8(byteOffset++);
  for (let index2 = 0; index2 < aheadCount; index2++) {
    if (byteOffset + 1 > byteLength) {
      return null;
    }
    const uint8 = view.getUint8(byteOffset++);
    const value = uint8 >> 4;
    if (byteOffset + value * commandBytes > byteLength) {
      return null;
    }
    const frames = [];
    for (let index3 = 0; index3 < value; index3++, byteOffset += commandBytes) {
      frames.push(readCommand(view, byteOffset));
    }
    ahead.push({
      slot: uint8 & 15,
      frames
    });
  }
  if (byteOffset + 1 > byteLength) {
    return null;
  }
  const events = [];
  const eventCount = view.getUint8(byteOffset++);
  if (byteOffset + eventCount * eventRecordBytes + 2 > byteLength) {
    return null;
  }
  for (let index4 = 0; index4 < eventCount; index4++, byteOffset += eventRecordBytes) {
    const type = roomEventTypes[view.getUint8(byteOffset)];
    const float322 = view.getFloat32(byteOffset + 9, true);
    if (!type || !Number.isFinite(float322)) {
      return null;
    }
    const uint82 = view.getUint8(byteOffset + 2);
    const hash = view.getUint32(byteOffset + 14, true);
    events.push({
      hash,
      e: {
        type,
        tick: tick - view.getUint8(byteOffset + 1),
        key: `#${hash.toString(36)}`,
        a: (uint82 >> 4) - 1,
        b: (uint82 & 15) - 1,
        x: view.getInt16(byteOffset + 3, true) / eventUnitsPerMetre,
        y: view.getInt16(byteOffset + 5, true) / eventUnitsPerMetre,
        z: view.getInt16(byteOffset + 7, true) / eventUnitsPerMetre,
        v: float322,
        k: view.getInt8(byteOffset + 13)
      }
    });
  }
  const stateByteLength = view.getUint16(byteOffset, true);
  if (byteOffset + 2 + stateByteLength !== byteLength) {
    return null;
  }
  return {
    match: view.getUint8(2),
    epoch: view.getUint8(3),
    tick,
    held: view.getUint8(1) === 1,
    echoes,
    ahead,
    events,
    state: bytes.subarray(byteOffset + 2)
  };
}
// Read the little-endian tick at offset four without validating the snapshot tag or body, returning zero for fewer than eight bytes.
const peekSnapshotTick = bytes => bytes.length < 8 ? 0 : new DataView(bytes.buffer, bytes.byteOffset, 8).getUint32(4, true);

export { decodeSnapshotPacket, encodeSnapshotPacket, hashEventKey, peekSnapshotTick }
