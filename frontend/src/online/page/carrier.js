// Hosting channel and presence coordination. See issues 113, 119.

import { codeAlphabet, codeLength, roomProtocolVersion } from '../protocol/fields.js'
import { parseRoomSummary } from '../protocol/responses.js'
import { withRoomTimeout } from '../protocol/timeouts.js'
import { PageRoomChannel, joinPageTimeoutMs, pageCancelledMessage, pageUnreachableMessage } from './channel.js'

// Keep the first valid peer listing per code and return up to 60 rooms ordered by joinability and then descending player count so quick entry can select the first joinable room.
function createPageCarrier(pageRoom, environment) {
  const roomsByCode = new Map();
  let activeRoom = null;
  let lastPresenceJson = "null";
  let openGeneration = 0;
  function publishRoomSummary(first, second) {
    const rim = first && [roomProtocolVersion, first.code, first.players, first.max, first.court, first.phase, first.host, second ? 1 : 0];
    const value = JSON.stringify(rim);
    if (value !== lastPresenceJson) {
      lastPresenceJson = value;
      pageRoom.presence({
        rim
      }).catch(() => {});
    }
  }
  function readRoomListings() {
    const items = [];
    for (const item of pageRoom.peers()) {
      const rim = item.presence.rim;
      if (item.isMe || item.kind === "agent" || !Array.isArray(rim) || rim[0] !== roomProtocolVersion) {
        continue;
      }
      const room = parseRoomSummary({
        code: rim[1],
        players: rim[2],
        max: rim[3],
        court: rim[4],
        phase: rim[5],
        host: rim[6]
      });
      if (room && !items.some(item2 => item2.room.code === room.code)) {
        items.push({
          room,
          joinable: rim[7] === 1
        });
      }
    }
    return items.sort((left, right) => Number(right.joinable) - Number(left.joinable) || right.room.players - left.room.players).slice(0, 60);
  }
  async function getOrJoinRoom(value) {
    const value2 = roomsByCode.get(value);
    if (value2) {
      return value2;
    }
    let result;
    try {
      result = await withRoomTimeout(pageRoom.join(`rimlight-${value.toLowerCase()}`), joinPageTimeoutMs, environment.after, () => {
        throw new Error("late");
      });
    } catch {
      throw new Error(pageUnreachableMessage);
    }
    let result2 = roomsByCode.get(value);
    if (!result2) {
      result2 = new PageRoomChannel(environment, value, result, (first, second) => {
        if (activeRoom === result2) {
          publishRoomSummary(first, second);
        }
      }, () => roomsByCode.delete(value));
      roomsByCode.set(value, result2);
    }
    return result2;
  }
  function setActiveRoom(value) {
    if (activeRoom !== value) {
      activeRoom?.leave();
    }
    activeRoom = value;
  }
  async function hostNewRoom(first, second) {
    const openGeneration2 = openGeneration;
    for (;;) {
      const value = Array.from({
        length: codeLength
      }, () => codeAlphabet[environment.random() % codeAlphabet.length]).join("");
      const value2 = await getOrJoinRoom(value);
      await new Promise(resolve => environment.after(300, resolve));
      if (openGeneration2 !== openGeneration || value2.taken) {
        value2.leave();
        if (openGeneration2 !== openGeneration) {
          throw new Error(pageCancelledMessage);
        }
        continue;
      }
      setActiveRoom(value2);
      return value2.open(first, second);
    }
  }
  return {
    kind: "page",
    rooms: () => Promise.resolve(readRoomListings().map(item => item.room)),
    async open(request, handlers) {
      const generation = ++openGeneration;
      let roomCode = request.kind === "join" ? request.code : "";
      if (request.kind === "quick") {
        roomCode = readRoomListings().find(item => item.joinable)?.room.code ?? "";
      }
      if (!roomCode) {
        return hostNewRoom(request.kind === "quick" || request.kind === "create" && request.isPublic, handlers);
      }
      const room = await getOrJoinRoom(roomCode);
      if (generation !== openGeneration) {
        throw new Error(pageCancelledMessage);
      }
      setActiveRoom(room);
      return room.join(handlers);
    },
    leave() {
      openGeneration++;
      activeRoom?.leave();
      activeRoom = null;
      publishRoomSummary(null, false);
    }
  };
}

export { createPageCarrier }
