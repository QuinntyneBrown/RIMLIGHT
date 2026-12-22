// Hosting channel and presence coordination. See issues 113, 119.

import { roomLimits } from '../protocol/fields.js'
import { encodePageHostMessage, newPageStream, pageCloseGraceMs, pageHostHeader, pagePresenceBudget, pageSnapshotBudget, readPageGuestAck, readPageOffer } from './headers.js'
import { PageMessageInbox, PageMessageOutbox, decodePageBytes, encodePageBytes, isPageChunkBatch } from './chunks.js'
import { PageLobbyAuthority } from '../host/lobby.js'
import { parseRoomClientMessage } from '../protocol/requests.js'

const guestExpiryMs = 8e3;
const congestedAckExpiryMs = 2e3;
const pageHeartbeatMs = 500;
const maxGuestStreams = roomLimits.clients + 8;
const maxKnownStreams = 500;
// Route the hosting player's messages and frames locally through microtasks, withholding broadcasts until the first direct reply and suppressing delivery after disconnection.
class PageHostLoopback {
  constructor(host, handlers) {
    this.host = host;
    this.ev = handlers;
  }
  id = null;
  over = false;
  heard = false;
  port = {
    send: value4 => {
      this.heard = true;
      this.text(value4);
    },
    frame: () => {},
    close: () => queueMicrotask(() => this.lose())
  };
  send(json) {
    queueMicrotask(() => {
      if (!this.over) {
        this.host.fromHome(this, json);
      }
    });
  }
  frame(inputBytes) {
    queueMicrotask(() => {
      if (!this.over && this.id) {
        this.host.room.frame(this.id, inputBytes);
      }
    });
  }
  close() {
    queueMicrotask(() => {
      if (!this.over) {
        this.over = true;
        if (this.id) {
          this.host.room.disconnect(this.id, this.port);
        }
      }
    });
  }
  text(json) {
    if (this.heard) {
      queueMicrotask(() => {
        if (!this.over) {
          this.ev.text(json);
        }
      });
    }
  }
  picture(snapshotBytes2) {
    if (this.heard) {
      queueMicrotask(() => {
        if (!this.over) {
          this.ev.frame(snapshotBytes2);
        }
      });
    }
  }
  lose() {
    if (!this.over) {
      this.over = true;
      this.ev.lost();
    }
  }
}
// Publish the host heartbeat, guest acknowledgements, latest frame and queued chunks through presence, keeping chunks until every remaining guest acknowledges them.
class PageRoomHost {
  constructor(environment, origin, writePresence, roomOptions, restoredRoom) {
    this.env = environment;
    this.origin = origin;
    this.write = writePresence;
    this.stream = newPageStream(environment);
    this.epoch = restoredRoom?.epoch ?? 0;
    this.out = new PageMessageOutbox(this.stream);
    this.room = new PageLobbyAuthority({
      ...roomOptions,
      now: environment.now,
      random: environment.random,
      maxFrame: pageSnapshotBudget,
      replicate: true,
      broadcast: {
        send: value4 => this.say(null, value4),
        frame: last => {
          this.last = last;
          this.frame = encodePageBytes(last);
          this.dirty = true;
          this.home?.picture(last);
        }
      }
    }, restoredRoom);
  }
  room;
  stream;
  epoch;
  over = false;
  out;
  guests = new Map();
  known = new Set();
  home = null;
  player = "";
  frame = null;
  last = null;
  beat = 0;
  beatAt = -1 / 0;
  dirty = true;
  crowded = false;
  leavingAt = -1;
  get leaving() {
    return this.leavingAt >= 0;
  }
  get busy() {
    return this.room.lobby.phase === "match" || this.room.lobby.phase === "results";
  }
  get heirs() {
    for (const item26 of this.guests.values()) {
      if (item26.id && !item26.lost && item26.endAt < 0 && item26.presence && item26.presence.w !== 1 && readPageOffer(item26.presence)?.epoch === this.epoch) {
        return true;
      }
    }
    return false;
  }
  get copy() {
    const {
      lobby,
      start
    } = this.room;
    return {
      stream: this.stream,
      epoch: this.epoch,
      player: "",
      lobby,
      keys: this.room.keys(),
      start,
      frame: this.last
    };
  }
  welcome(handlers) {
    this.home?.close();
    return this.home = new PageHostLoopback(this, handlers);
  }
  fromHome(localConnection, json) {
    if (localConnection.id) {
      this.room.message(localConnection.id, json);
      return;
    }
    const message = parseRoomClientMessage(json);
    if (message?.t === "hello") {
      localConnection.id = this.room.connect(localConnection.port, message, this.origin);
      this.player = localConnection.id ?? "";
      this.dirty = true;
    }
  }
  resign() {
    if (!(this.leavingAt >= 0)) {
      this.leavingAt = this.env.now();
      this.dirty = true;
      this.home?.lose();
    }
  }
  pump(nowMs, pagesByPeer) {
    if (this.over) {
      return;
    }
    if (this.leavingAt < 0) {
      this.room.update();
    }
    if (pagesByPeer) {
      this.listen(nowMs, pagesByPeer);
    }
    let acknowledgedThrough = this.out.last;
    for (const item26 of this.guests.values()) {
      if (!item26.lost) {
        acknowledgedThrough = Math.min(acknowledgedThrough, item26.read);
      }
    }
    if (acknowledgedThrough > this.out.done) {
      this.out.read(acknowledgedThrough);
      this.dirty = true;
    }
    if (this.frame && !this.busy) {
      this.frame = null;
      this.dirty = true;
    }
    if (nowMs - this.beatAt > pageHeartbeatMs) {
      this.beatAt = nowMs;
      this.beat++;
      this.dirty = true;
    }
    if (this.leavingAt >= 0 && (this.out.empty && !this.dirty || nowMs - this.leavingAt > pageCloseGraceMs)) {
      this.stop();
    } else {
      if (this.dirty) {
        this.publish();
      }
    }
  }
  stop() {
    this.over = true;
    this.write({
      h: null,
      s: null,
      o: null,
      k: null
    });
    this.home?.lose();
  }
  publish() {
    this.dirty = false;
    const hostHeader = pageHostHeader(this.epoch, this.beat, this.leavingAt >= 0 ? Math.max(1, this.out.last) : 0, this.player);
    const guestAcks = [];
    for (const item26 of this.guests.values()) {
      if (item26.lost) {
        guestAcks.push(item26.stream, -1);
      } else {
        if (item26.talking) {
          guestAcks.push(item26.stream, item26.inbox.last);
        }
      }
    }
    const reservedLength = JSON.stringify([hostHeader, guestAcks]).length + (this.frame?.length ?? 0) + 30;
    const chunkBatch = this.out.pack(pagePresenceBudget - reservedLength);
    this.crowded = chunkBatch.length - 2 < this.out.length;
    this.write({
      h: hostHeader,
      k: guestAcks.length ? guestAcks : null,
      s: this.frame,
      o: chunkBatch
    });
  }
  say(recipientStreamId, json) {
    this.out.push(encodePageHostMessage(recipientStreamId, json));
    this.dirty = true;
    if (recipientStreamId === null) {
      this.home?.text(json);
    }
  }
  listen(nowMs, pagesByPeer) {
    for (const [guest, guest2] of this.guests) {
      const value4 = pagesByPeer.get(guest);
      if (!value4 || nowMs - value4.changedAt > guestExpiryMs) {
        this.forget(guest, guest2);
      }
    }
    for (const item26 of pagesByPeer.values()) {
      const pageGuestAck = readPageGuestAck(item26.presence);
      const value5 = item26.presence.o;
      const value6 = pageGuestAck?.[0] === this.stream && isPageChunkBatch(value5);
      let result2 = this.guests.get(item26.peer);
      if (result2 && (!value6 || result2.stream !== value5[0])) {
        this.forget(item26.peer, result2);
        result2 = undefined;
      }
      if (!!value6) {
        if (!result2) {
          if (this.guests.size >= maxGuestStreams || nowMs - item26.changedAt > guestExpiryMs) {
            continue;
          }
          result2 = this.newGuest(value5, item26.origin, pageGuestAck[1], nowMs);
          this.guests.set(item26.peer, result2);
        }
        if (result2.presence !== item26.presence) {
          this.hear(result2, item26.presence, pageGuestAck[1], value5, nowMs);
        }
        this.watch(result2, nowMs);
      }
    }
  }
  newGuest(chunkBatch, origin, hostSequenceAck, nowMs) {
    const guestStreamId = chunkBatch[0];
    const guest = {
      stream: guestStreamId,
      origin,
      inbox: new PageMessageInbox(),
      id: null,
      presence: null,
      input: null,
      talking: false,
      read: hostSequenceAck,
      readAt: nowMs,
      endAt: -1,
      endedAt: 0,
      lost: chunkBatch[1] !== 1 || this.known.has(guestStreamId),
      port: {
        send: value4 => this.say(guestStreamId, value4),
        frame: () => {},
        close: () => {
          guest.endAt = this.out.last;
          guest.endedAt = this.env.now();
        }
      }
    };
    this.known.add(guestStreamId);
    if (this.known.size > maxKnownStreams) {
      for (const item26 of this.known) {
        this.known.delete(item26);
        break;
      }
    }
    this.dirty = true;
    return guest;
  }
  hear(guest, presence, hostSequenceAck, chunkBatch, nowMs) {
    guest.presence = presence;
    if (hostSequenceAck > guest.read) {
      guest.read = hostSequenceAck;
      guest.readAt = nowMs;
    }
    if (guest.lost || this.leavingAt >= 0) {
      return;
    }
    const previousSequence = guest.inbox.last;
    const wasTalking = guest.talking;
    const continuous = guest.inbox.take(chunkBatch, values2 => {
      if (guest.endAt >= 0) {
        return false;
      }
      if (guest.id) {
        this.room.message(guest.id, values2.length <= roomLimits.json ? values2 : null);
      } else {
        const roomClientMessage = parseRoomClientMessage(values2);
        if (roomClientMessage?.t === "hello") {
          guest.id = this.room.connect(guest.port, roomClientMessage, guest.origin);
        }
      }
      return guest.endAt < 0;
    });
    guest.talking = chunkBatch.length > 2;
    if (guest.inbox.last !== previousSequence || guest.talking !== wasTalking) {
      this.dirty = true;
    }
    if (!continuous) {
      this.lose(guest);
    }
    const encodedInput = presence.i;
    if (encodedInput === guest.input || typeof encodedInput != "string") {
      return;
    }
    guest.input = encodedInput;
    const inputBytes = encodedInput.length <= 2e3 ? decodePageBytes(encodedInput) : null;
    if (inputBytes && guest.id && guest.endAt < 0) {
      this.room.frame(guest.id, inputBytes);
    }
  }
  watch(guest, nowMs) {
    if (guest.lost) {
      return;
    }
    if (guest.read >= this.out.last) {
      guest.readAt = nowMs;
    }
    if (guest.endAt >= 0 && (guest.read >= guest.endAt || nowMs - guest.endedAt > 3e3) || nowMs - guest.readAt > (this.crowded ? congestedAckExpiryMs : guestExpiryMs)) {
      this.lose(guest);
    }
  }
  lose(guest) {
    guest.lost = true;
    this.dirty = true;
    if (guest.id) {
      this.room.disconnect(guest.id, guest.port);
    }
  }
  forget(peerId, guest) {
    this.guests.delete(peerId);
    this.lose(guest);
  }
}

export { PageRoomHost }
