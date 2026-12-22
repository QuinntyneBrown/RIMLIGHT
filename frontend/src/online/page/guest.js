// Stream fragmentation, message assembly and page transport. See issues 113.

import { PageMessageInbox, PageMessageOutbox, decodePageBytes, encodePageBytes, isPageChunkBatch } from './chunks.js'
import { decodePageHostMessage, findPageHostAck, newPageStream, pageCloseGraceMs, pageHostExpiryMs, pagePresenceBudget, pageProgress, readPageHostAnnouncement } from './headers.js'
import { parseRoomHostMessage } from '../protocol/responses.js'
import { applyLobbyUpdate } from '../client/lobby.js'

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
    this.out = new PageMessageOutbox(newPageStream(environment));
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
      this.input = encodePageBytes(inputBytes);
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
    if (this.closedAt >= 0 && (this.out.empty || nowMs - this.closedAt > pageCloseGraceMs)) {
      this.over = true;
      return;
    }
    const hostAnnouncement = hostPage && nowMs - hostPage.changedAt < pageHostExpiryMs ? readPageHostAnnouncement(hostPage.presence) : null;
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
    const snapshotBytes2 = hostPresence.s.length < 6e3 ? decodePageBytes(hostPresence.s) : null;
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
      o: this.out.pack(pagePresenceBudget - (this.input?.length ?? 0) - 120),
      c: this.copy?.keys ? [this.epoch, pageProgress(this.copy), 0] : null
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

export { PageGuestConnection }
