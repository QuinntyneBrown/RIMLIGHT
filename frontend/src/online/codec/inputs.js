// Event, state and input packet formats. See issues 116.

import { commandBytes, readCommand, writeCommand } from '../../match/commands.js'
import { inputPacketTag, maxInputTicks } from './format.js'

// Write the 15-byte header (73, match, epoch, players, uint16 stamp in milliseconds, uint32 ack and newest ticks, tick count) in little-endian order, then copy samples in caller order, oldest tick first and ascending slot within each tick.
function encodeInputPacket(packet) {
  const tickCount = packet.players ? packet.frames.length / packet.players : 0;
  const bytes = new Uint8Array(15 + packet.frames.length * commandBytes);
  const view = new DataView(bytes.buffer);
  view.setUint8(0, inputPacketTag);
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
  if (byteLength < 15 || bytes[0] !== inputPacketTag) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, byteLength);
  const playerCount = view.getUint8(3);
  const tickCount = view.getUint8(14);
  if (playerCount > 4 || tickCount > maxInputTicks || byteLength !== 15 + tickCount * playerCount * commandBytes) {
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

export { decodeInputPacket, encodeInputPacket }
