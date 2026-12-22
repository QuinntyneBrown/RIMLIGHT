// Stream fragmentation, message assembly and page transport. See issues 113.

import { normalizeRoomText, parseRoomHostMessage, protocolHelper5, protocolLimit1, roomLimits } from './protocol.js'
import { peekSnapshotTick } from './packets.js'

// Return a new lobby by merging the patch, appending a chat entry in arrival order with a 40-entry limit or updating only seats whose peers have ping samples.
function applyLobbyUpdate(lobby, message) {
  switch (message.t) {
    case "lobby":
      return {
        ...lobby,
        ...message.patch
      };
    case "chat":
      return {
        ...lobby,
        chat: [...lobby.chat, message.m].slice(-40)
      };
    case "pings":
      return {
        ...lobby,
        seats: lobby.seats.map(item => item.peer && item.peer in message.p ? {
          ...item,
          ping: message.p[item.peer]
        } : item)
      };
  }
}
const transportLimit1 = 560;
const transportLimit2 = 12e4;
const transportObject1 = new TextEncoder();
const transportHelper1 = value => transportObject1.encode(value).length;
// Exchange double quotes and tildes to reduce JSON escaping on send and apply the same swap after assembly to restore both characters.
const swapPageQuotesAndTildes = text => text.replace(/["~]/g, value => value === '"' ? "~" : '"');
// Count the UTF-8 bytes of an escaped JSON string without its two enclosing quotes for chunk sizing and batch budgeting.
const measureJsonStringContentBytes = text => transportHelper1(JSON.stringify(text)) - 2;
// Swap quotes and tildes, limit each payload to 560 JSON-escaped UTF-8 bytes before tagging and mark a whole message with A or its first, middle and final chunks with B, C and D.
function splitPageMessage(message) {
  const swappedText = swapPageQuotesAndTildes(message);
  if (measureJsonStringContentBytes(swappedText) <= transportLimit1) {
    return [`A${swappedText}`];
  }
  const parts = [];
  let offset = 0;
  for (; offset < swappedText.length;) {
    let minValue = Math.min(swappedText.length, offset + transportLimit1);
    for (; measureJsonStringContentBytes(swappedText.slice(offset, minValue)) > transportLimit1;) {
      minValue = offset + Math.max(1, Math.floor((minValue - offset) * .7));
    }
    parts.push(swappedText.slice(offset, minValue));
    offset = minValue;
  }
  return parts.map((item, index) => (index === 0 ? "B" : index === parts.length - 1 ? "D" : "C") + item);
}
// Queue chunks from sequence 1, discard the acknowledged prefix and pack the remainder in order, always including the first pending chunk even when it exceeds the byte budget.
class PageMessageOutbox {
  constructor(streamId) {
    this.stream = streamId;
  }
  first = 1;
  waiting = [];
  push(message) {
    this.waiting.push(...splitPageMessage(message));
  }
  get empty() {
    return this.waiting.length === 0;
  }
  get length() {
    return this.waiting.length;
  }
  get done() {
    return this.first - 1;
  }
  get last() {
    return this.first + this.waiting.length - 1;
  }
  read(acknowledgedThrough) {
    const removeCount = Math.min(this.waiting.length, acknowledgedThrough - this.first + 1);
    if (!(removeCount <= 0)) {
      this.waiting.splice(0, removeCount);
      this.first += removeCount;
    }
  }
  pack(budgetBytes) {
    const batch = [this.stream, this.first];
    let remainingBytes = budgetBytes - 24;
    for (const item29 of this.waiting) {
      remainingBytes -= measureJsonStringContentBytes(item29) + 3;
      if (remainingBytes < 0 && batch.length > 2) {
        break;
      }
      batch.push(item29);
    }
    return batch;
  }
}
// Accept arrays shorter than 200 entries with an unsigned 32-bit stream ID, a first sequence from 1 to 1,000,000,000 and zero or more string chunks.
function isPageChunkBatch(batch) {
  return Array.isArray(batch) && batch.length < 200 && protocolHelper5(batch[0], 0, 4294967295) && protocolHelper5(batch[1], 1, 1e9) && batch.every((item, index) => index < 2 || typeof item == "string");
}
// Skip duplicate sequences and discard partial messages on a gap or stream change, still delivering complete messages from that batch before returning false to signal discontinuity.
class PageMessageInbox {
  stream = -1;
  last = 0;
  part = null;
  take(batch, onMessage) {
    const [streamId, firstSequence] = batch;
    let continuous = true;
    if (streamId !== this.stream) {
      continuous = this.stream < 0 && firstSequence === 1;
      this.stream = streamId;
      this.last = firstSequence - 1;
      this.part = null;
    } else {
      if (firstSequence > this.last + 1) {
        continuous = false;
        this.last = firstSequence - 1;
        this.part = null;
      }
    }
    for (let index16 = 2; index16 < batch.length; index16++) {
      const last = firstSequence + index16 - 2;
      if (last <= this.last) {
        continue;
      }
      this.last = last;
      const values2 = batch[index16];
      const part = values2.slice(1);
      let result2 = null;
      switch (values2[0]) {
        case "A":
          result2 = part;
          this.part = null;
          break;
        case "B":
          this.part = part;
          break;
        case "C":
          if (this.part !== null) {
            this.part += part;
          }
          break;
        case "D":
          if (this.part !== null) {
            result2 = this.part + part;
          }
          this.part = null;
          break;
      }
      if (this.part !== null && this.part.length > transportLimit2) {
        this.part = null;
      }
      if (result2 !== null && onMessage(swapPageQuotesAndTildes(result2)) === false) {
        break;
      }
    }
    return continuous;
  }
}
function transportHelper2(values) {
  let text = "";
  for (let index = 0; index < values.length; index++) {
    text += String.fromCharCode(values[index]);
  }
  return btoa(text);
}
function transportHelper3(value) {
  try {
    const values = atob(value);
    const uint8Array = new Uint8Array(values.length);
    for (let index = 0; index < values.length; index++) {
      uint8Array[index] = values.charCodeAt(index);
    }
    return uint8Array;
  } catch {
    return null;
  }
}
const transportLimit3 = 3500;
const transportLimit4 = 1950;
const transportLimit5 = 5e3;
const transportLimit6 = 1200;
const transportHelper4 = (x, y, z, w) => [protocolLimit1, x, y, z, w];
// Read the epoch and player from the host header and the stream ID from a valid chunk batch, using zero for a missing or invalid final sequence.
function readPageHostAnnouncement(presence) {
  const {
    h: hostHeader,
    o: chunkBatch
  } = presence;
  if (!Array.isArray(hostHeader) || !protocolHelper5(hostHeader[1], 0, 1e9) || !isPageChunkBatch(chunkBatch)) {
    return null;
  }
  return {
    epoch: hostHeader[1],
    lastWord: protocolHelper5(hostHeader[3], 1, 1e9) ? hostHeader[3] : 0,
    player: normalizeRoomText(hostHeader[4], 64),
    stream: chunkBatch[0]
  };
}
function transportHelper5(value) {
  const {
    c: value2
  } = value;
  if (Array.isArray(value2) && protocolHelper5(value2[0], 0, 1e9) && protocolHelper5(value2[1], 0, 1e15)) {
    return {
      epoch: value2[0],
      progress: value2[1]
    };
  }
  return null;
}
// Read the guest's two acknowledgement fields as a nonzero host stream ID and the last host sequence consumed, with zero meaning no chunks yet.
function readPageGuestAck(presence) {
  const {
    k: ackPair
  } = presence;
  if (Array.isArray(ackPair) && ackPair.length === 2 && protocolHelper5(ackPair[0], 1, 4294967295) && protocolHelper5(ackPair[1], 0, 1e9)) {
    return [ackPair[0], ackPair[1]];
  }
  return null;
}
// Look up the first matching guest stream in the host's acknowledgement pairs, returning its sequence, -1 for a lost guest or null for a missing or invalid acknowledgement.
function findPageHostAck(presence, guestStreamId) {
  const {
    k: ackPairs
  } = presence;
  if (!Array.isArray(ackPairs)) {
    return null;
  }
  for (let index = 0; index + 1 < ackPairs.length; index += 2) {
    if (ackPairs[index] === guestStreamId) {
      if (protocolHelper5(ackPairs[index + 1], -1, 1e9)) {
        return ackPairs[index + 1];
      }
      return null;
    }
  }
  return null;
}
// Prefix the JSON with the recipient's base-36 stream ID and a pipe, leaving the ID empty for broadcasts.
const encodePageHostMessage = (recipientStreamId, json) => `${recipientStreamId === null ? "" : recipientStreamId.toString(36)}|${json}`;
// Split at the first pipe to recover a base-36 recipient stream ID or null for broadcast while preserving pipes inside the JSON.
function decodePageHostMessage(message) {
  const separatorIndex = message.indexOf("|");
  const recipientText = message.slice(0, separatorIndex);
  return {
    to: recipientText ? parseInt(recipientText, 36) : null,
    json: message.slice(separatorIndex + 1)
  };
}
const transportHelper6 = value => value.random() >>> 0 || 1;
const transportHelper7 = value => Math.max(value.keys?.matches ?? 0, value.start?.no ?? 0) * 1e7 + (value.frame ? peekSnapshotTick(value.frame) : 0);
// Ignore broadcasts until addressed on this guest stream, then deliver complete messages before reporting a sequence gap but disconnect before reading a different host stream.
class PageGuestConnection {
  constructor(environment, hostPeerId, hostStreamId, hostEpoch, replicatedKeys, handlers, writePresence) {
    this.env = environment;
    this.host = hostPeerId;
    this.stream = hostStreamId;
    this.epoch = hostEpoch;
    this.keys = replicatedKeys;
    this.ev = handlers;
    this.write = writePresence;
    this.out = new PageMessageOutbox(transportHelper6(environment));
  }
  copy = null;
  over = false;
  released = false;
  out;
  inbox = new PageMessageInbox();
  presence = null;
  heard = false;
  input = null;
  picture = null;
  closedAt = -1;
  dirty = true;
  send(json) {
    if (!(this.closedAt >= 0)) {
      this.out.push(json);
      this.dirty = true;
    }
  }
  frame(inputBytes) {
    if (!(this.closedAt >= 0 || this.over)) {
      this.input = transportHelper2(inputBytes);
      this.publish();
    }
  }
  close() {
    if (this.closedAt < 0) {
      this.closedAt = this.env.now();
    }
  }
  get closing() {
    return this.closedAt >= 0;
  }
  pump(nowMs, hostPage) {
    if (this.over) {
      return;
    }
    if (this.closedAt >= 0 && (this.out.empty || nowMs - this.closedAt > transportLimit6)) {
      this.over = true;
      return;
    }
    const hostAnnouncement = hostPage && nowMs - hostPage.changedAt < transportLimit5 ? readPageHostAnnouncement(hostPage.presence) : null;
    if (!hostPage || !hostAnnouncement || hostAnnouncement.stream !== this.stream) {
      this.lose();
      return;
    }
    if (hostPage.presence !== this.presence) {
      this.presence = hostPage.presence;
      const pageHostAck = findPageHostAck(hostPage.presence, this.out.stream);
      if (pageHostAck === -1) {
        this.lose();
        return;
      }
      if (pageHostAck !== null && pageHostAck > this.out.done) {
        this.out.read(pageHostAck);
        this.dirty = true;
      }
      this.read(hostPage.presence);
      if (this.over) {
        return;
      }
      if (this.copy) {
        this.copy.player = hostAnnouncement.player;
      }
      if (hostAnnouncement.lastWord && this.inbox.last >= hostAnnouncement.lastWord) {
        this.released = true;
        this.publish();
        this.lose();
        return;
      }
    }
    if (this.dirty) {
      this.publish();
    }
  }
  read(hostPresence) {
    if (!isPageChunkBatch(hostPresence.o)) {
      return;
    }
    const previousSequence = this.inbox.last;
    const wasAddressed = this.heard;
    const continuous = this.inbox.take(hostPresence.o, value4 => {
      const {
        to,
        json
      } = decodePageHostMessage(value4);
      if (to === null ? this.heard : to === this.out.stream) {
        this.hear(json);
      }
      if (to === this.out.stream) {
        this.heard = true;
      }
      return !this.over;
    });
    if (this.inbox.last !== previousSequence) {
      this.dirty = true;
    }
    if (!continuous && wasAddressed) {
      this.lose();
      return;
    }
    if (!this.heard || this.over || hostPresence.s === this.picture || typeof hostPresence.s != "string") {
      return;
    }
    this.picture = hostPresence.s;
    const snapshotBytes2 = hostPresence.s.length < 6e3 ? transportHelper3(hostPresence.s) : null;
    if (snapshotBytes2) {
      if (this.copy) {
        this.copy.frame = snapshotBytes2;
      }
      if (this.closedAt < 0) {
        this.ev.frame(snapshotBytes2);
      }
    }
  }
  hear(json) {
    this.remember(json);
    if (this.closedAt < 0) {
      this.ev.text(json);
    }
  }
  remember(json) {
    const message = parseRoomHostMessage(json);
    if (message?.t === "welcome") {
      this.copy = {
        stream: this.stream,
        epoch: this.epoch,
        player: "",
        lobby: message.lobby,
        keys: this.keys,
        start: message.start,
        frame: null
      };
      return;
    }
    const roomCopy = this.copy;
    if (!(!roomCopy || !message)) {
      if (message.t === "lobby" || message.t === "chat" || message.t === "pings") {
        roomCopy.lobby = applyLobbyUpdate(roomCopy.lobby, message);
      } else {
        if (message.t === "start") {
          roomCopy.start = message.start;
          roomCopy.frame = null;
        } else {
          if (message.t === "keys") {
            roomCopy.keys = message.keys;
            this.dirty = true;
          }
        }
      }
    }
  }
  publish() {
    this.dirty = false;
    this.write({
      k: [this.stream, this.inbox.last],
      i: this.input,
      o: this.out.pack(transportLimit3 - (this.input?.length ?? 0) - 120),
      c: this.copy?.keys ? [this.epoch, transportHelper7(this.copy), 0] : null
    });
  }
  lose() {
    if (!this.over) {
      this.over = true;
      if (this.closedAt < 0) {
        this.ev.lost();
      }
    }
  }
}
const transportLimit7 = 5;
const transportLimit8 = 3;
const transportLimit9 = 5e3;
const transportLimit10 = 15e3;
const transportLimit11 = 4e3;
const transportLimit12 = 12e4;
const transportLimit13 = 6e3;
const transportValue1 = roomLimits.resumeMs + 5e3;
const transportLimit14 = 1e3;
const transportLimit15 = 6e4;
const transportValue2 = roomLimits.clients * 2;

export { PageGuestConnection, PageMessageInbox, PageMessageOutbox, applyLobbyUpdate, encodePageHostMessage, isPageChunkBatch, readPageGuestAck, readPageHostAnnouncement, transportHelper2, transportHelper3, transportHelper4, transportHelper5, transportHelper6, transportHelper7, transportLimit10, transportLimit11, transportLimit12, transportLimit13, transportLimit14, transportLimit15, transportLimit3, transportLimit4, transportLimit5, transportLimit6, transportLimit7, transportLimit8, transportLimit9, transportValue1, transportValue2 }
