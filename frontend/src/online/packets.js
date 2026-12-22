// Event, state and input packet formats. See issues 116.

import { protocolObject4, protocolObject5 } from './protocol.js'
import { clamp, hashText } from '../match/math.js'
import { commandBytes, readCommand, writeCommand } from '../match/commands.js'
import packetsSettings1 from '../data/online/packets/packetsSettings1.json' with {type:'json'}

const packetsHelper1 = (first, second) => first >>> second | first << 32 - second;
function packetsHelper2(values) {
  const length = values.length;
  const value = (length + 8 >> 6) + 1;
  const uint8Array = new Uint8Array(value * 64);
  for (let index = 0; index < length; index++) {
    uint8Array[index] = values.charCodeAt(index) & 255;
  }
  uint8Array[length] = 128;
  const dataView = new DataView(uint8Array.buffer);
  dataView.setUint32(uint8Array.length - 4, length * 8);
  const values2 = protocolObject5.slice();
  const uint32Array = new Uint32Array(64);
  for (let index2 = 0; index2 < value; index2++) {
    for (let index3 = 0; index3 < 16; index3++) {
      uint32Array[index3] = dataView.getUint32(index2 * 64 + index3 * 4);
    }
    for (let index4 = 16; index4 < 64; index4++) {
      const value2 = packetsHelper1(uint32Array[index4 - 15], 7) ^ packetsHelper1(uint32Array[index4 - 15], 18) ^ uint32Array[index4 - 15] >>> 3;
      const value3 = packetsHelper1(uint32Array[index4 - 2], 17) ^ packetsHelper1(uint32Array[index4 - 2], 19) ^ uint32Array[index4 - 2] >>> 10;
      uint32Array[index4] = uint32Array[index4 - 16] + value2 + uint32Array[index4 - 7] + value3;
    }
    const value4 = values2.slice();
    for (let index5 = 0; index5 < 64; index5++) {
      const value5 = packetsHelper1(value4[4], 6) ^ packetsHelper1(value4[4], 11) ^ packetsHelper1(value4[4], 25);
      const value6 = value4[4] & value4[5] ^ ~value4[4] & value4[6];
      const value7 = value4[7] + value5 + value6 + protocolObject4[index5] + uint32Array[index5] >>> 0;
      const value8 = packetsHelper1(value4[0], 2) ^ packetsHelper1(value4[0], 13) ^ packetsHelper1(value4[0], 22);
      const value9 = value4[0] & value4[1] ^ value4[0] & value4[2] ^ value4[1] & value4[2];
      value4[7] = value4[6];
      value4[6] = value4[5];
      value4[5] = value4[4];
      value4[4] = value4[3] + value7;
      value4[3] = value4[2];
      value4[2] = value4[1];
      value4[1] = value4[0];
      value4[0] = value7 + value8 + value9;
    }
    for (let index6 = 0; index6 < 8; index6++) {
      values2[index6] += value4[index6];
    }
  }
  let text = "";
  for (const item of values2) {
    text += item.toString(16).padStart(8, "0");
  }
  return text;
}
const packetsLimit1 = 1e3;
const packetsLimit2 = 40;
function packetsHelper3(first, second) {
  let result = packetsHelper2(first);
  for (let index = 0; index < second; index++) {
    result = packetsHelper2(result);
  }
  return result;
}
function packetsHelper4(first, second) {
  let first2 = first;
  for (let index = 0; index < packetsLimit2; index++) {
    if (first2 = packetsHelper2(first2), first2 === second) {
      return true;
    }
  }
  return false;
}
const packetsLimit3 = 83;
const packetsLimit4 = 73;
const packetsLimit5 = 32;
const packetsLimit6 = 10;
const packetsLimit7 = 127;
const packetsResult1 = Object.keys(packetsSettings1);
const packetsObject1 = new Map(packetsResult1.map((item, index) => [item, index]));
const packetsObject2 = new Set(["step", "squeak", "dribble", "land", "jump", "bounce", "fence", "callBall", "heat"]);
const packetsLimit8 = 18;
const packetsLimit9 = 1e3;
// Hash the original event key to the same unsigned 32-bit value for local predictions and snapshot confirmations so the receiver can match events without the original string.
const hashEventKey = eventKey => hashText(eventKey);
const packetsHelper5 = value => clamp(Math.round(value), -32768, 32767);
// Write tag 83, held, match, epoch and uint32 tick, then echoes (index, uint16 stamp and hold in ms, int16 last and at tick offsets, int8 margin in ticks), future input groups and events each prefixed by a uint8 count, then a uint16 length and state bytes.
function encodeSnapshotPacket(snapshot, maxPacketBytes = 1 / 0) {
  let bytesWithoutEvents = 9 + snapshot.echoes.length * 10 + 1 + 1 + 2 + snapshot.state.length;
  for (const item of snapshot.ahead) {
    bytesWithoutEvents += 1 + item.frames.length * commandBytes;
  }
  const eventCapacity = Math.min(255, Math.max(0, Math.floor((maxPacketBytes - bytesWithoutEvents) / packetsLimit8)));
  let eventsToWrite = snapshot.events;
  if (eventsToWrite.length > eventCapacity) {
    const values = eventsToWrite.filter(event => !packetsObject2.has(event.type));
    const values2 = eventsToWrite.filter(event => packetsObject2.has(event.type));
    eventsToWrite = values.length >= eventCapacity ? values.slice(values.length - eventCapacity) : [...values2.slice(values2.length - (eventCapacity - values.length)), ...values];
  }
  const bytes = new Uint8Array(bytesWithoutEvents + eventsToWrite.length * packetsLimit8);
  const view = new DataView(bytes.buffer);
  view.setUint8(0, packetsLimit3);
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
    view.setInt16(byteOffset + 5, packetsHelper5(echoe.last - snapshot.tick), true);
    view.setInt16(byteOffset + 7, packetsHelper5(echoe.at - snapshot.tick), true);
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
    view.setUint8(byteOffset, packetsObject1.get(item3.type) ?? 255);
    view.setUint8(byteOffset + 1, clamp(snapshot.tick - item3.tick, 0, 255));
    view.setUint8(byteOffset + 2, clamp(item3.a + 1, 0, 15) << 4 | clamp(item3.b + 1, 0, 15));
    view.setInt16(byteOffset + 3, packetsHelper5(item3.x * packetsLimit9), true);
    view.setInt16(byteOffset + 5, packetsHelper5(item3.y * packetsLimit9), true);
    view.setInt16(byteOffset + 7, packetsHelper5(item3.z * packetsLimit9), true);
    view.setFloat32(byteOffset + 9, Number.isFinite(item3.v) ? item3.v : 0, true);
    view.setInt8(byteOffset + 13, clamp(Math.round(item3.k), -128, 127));
    view.setUint32(byteOffset + 14, hashEventKey(item3.key), true);
    byteOffset += packetsLimit8;
  }
  view.setUint16(byteOffset, snapshot.state.length, true);
  bytes.set(snapshot.state, byteOffset + 2);
  return bytes;
}
// Restore echo ticks, split each future input header into a high count nibble and a low slot nibble, reconstruct events and return a state byte view, or return null for bad framing, unknown event types or nonfinite event values.
function decodeSnapshotPacket(bytes) {
  const byteLength = bytes.length;
  if (byteLength < 13 || bytes[0] !== packetsLimit3) {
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
  if (byteOffset + eventCount * packetsLimit8 + 2 > byteLength) {
    return null;
  }
  for (let index4 = 0; index4 < eventCount; index4++, byteOffset += packetsLimit8) {
    const type = packetsResult1[view.getUint8(byteOffset)];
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
        x: view.getInt16(byteOffset + 3, true) / packetsLimit9,
        y: view.getInt16(byteOffset + 5, true) / packetsLimit9,
        z: view.getInt16(byteOffset + 7, true) / packetsLimit9,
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
// Write the 15-byte header (73, match, epoch, players, uint16 stamp in milliseconds, uint32 ack and newest ticks, tick count) in little-endian order, then copy samples in caller order, oldest tick first and ascending slot within each tick.
function encodeInputPacket(packet) {
  const tickCount = packet.players ? packet.frames.length / packet.players : 0;
  const bytes = new Uint8Array(15 + packet.frames.length * commandBytes);
  const view = new DataView(bytes.buffer);
  view.setUint8(0, packetsLimit4);
  view.setUint8(1, packet.match & 255);
  view.setUint8(2, packet.epoch & 255);
  view.setUint8(3, packet.players);
  view.setUint16(4, packet.stamp & 65535, true);
  view.setUint32(6, packet.ack, true);
  view.setUint32(10, packet.newest, true);
  view.setUint8(14, tickCount);
  for (let index = 0, index2 = 15; index < packet.frames.length; index++, index2 += commandBytes) {
    writeCommand(packet.frames[index], view, index2);
  }
  return bytes;
}
// Accept empty reports but return null for a short header, a wrong tag, more than four players, more than 32 ticks or a size other than 15 plus six bytes per player per tick.
function decodeInputPacket(bytes) {
  const byteLength = bytes.length;
  if (byteLength < 15 || bytes[0] !== packetsLimit4) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, byteLength);
  const playerCount = view.getUint8(3);
  const tickCount = view.getUint8(14);
  if (playerCount > 4 || tickCount > packetsLimit5 || byteLength !== 15 + tickCount * playerCount * commandBytes) {
    return null;
  }
  const frames = [];
  for (let index = 0, index2 = 15; index < tickCount * playerCount; index++, index2 += commandBytes) {
    frames.push(readCommand(view, index2));
  }
  return {
    match: view.getUint8(1),
    epoch: view.getUint8(2),
    players: playerCount,
    stamp: view.getUint16(4, true),
    ack: view.getUint32(6, true),
    newest: view.getUint32(10, true),
    frames
  };
}

export { decodeInputPacket, decodeSnapshotPacket, encodeInputPacket, encodeSnapshotPacket, hashEventKey, packetsHelper2, packetsHelper3, packetsHelper4, packetsLimit1, packetsLimit5, packetsLimit6, packetsLimit7, peekSnapshotTick }
