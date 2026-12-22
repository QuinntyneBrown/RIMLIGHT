// Hosting channel and presence coordination. See issues 113, 119.

import { ProtocolController1, parseRoomClientMessage, protocolHelper1, protocolHelper18, protocolLimit1, protocolLimit2, protocolText2, roomLimits } from './protocol.js'
import { PageGuestConnection, PageMessageInbox, PageMessageOutbox, encodePageHostMessage, isPageChunkBatch, readPageGuestAck, readPageHostAnnouncement, transportHelper2, transportHelper3, transportHelper4, transportHelper5, transportHelper6, transportHelper7, transportLimit3, transportLimit4, transportLimit5, transportLimit6 } from './transport.js'
import { PageLobbyAuthority } from './lobby.js'
import { decodeSnapshotPacket } from './packets.js'

const presenceLimit1 = 8e3;
const presenceLimit2 = 2e3;
const presenceLimit3 = 500;
const presenceValue1 = roomLimits.clients + 8;
const presenceLimit4 = 500;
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
    this.stream = transportHelper6(environment);
    this.epoch = restoredRoom?.epoch ?? 0;
    this.out = new PageMessageOutbox(this.stream);
    this.room = new PageLobbyAuthority({
      ...roomOptions,
      now: environment.now,
      random: environment.random,
      maxFrame: transportLimit4,
      replicate: true,
      broadcast: {
        send: value4 => this.say(null, value4),
        frame: last => {
          this.last = last;
          this.frame = transportHelper2(last);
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
    for (const item29 of this.guests.values()) {
      if (item29.id && !item29.lost && item29.endAt < 0 && item29.presence && item29.presence.w !== 1 && transportHelper5(item29.presence)?.epoch === this.epoch) {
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
    for (const item29 of this.guests.values()) {
      if (!item29.lost) {
        acknowledgedThrough = Math.min(acknowledgedThrough, item29.read);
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
    if (nowMs - this.beatAt > presenceLimit3) {
      this.beatAt = nowMs;
      this.beat++;
      this.dirty = true;
    }
    if (this.leavingAt >= 0 && (this.out.empty && !this.dirty || nowMs - this.leavingAt > transportLimit6)) {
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
    const hostHeader = transportHelper4(this.epoch, this.beat, this.leavingAt >= 0 ? Math.max(1, this.out.last) : 0, this.player);
    const guestAcks = [];
    for (const item29 of this.guests.values()) {
      if (item29.lost) {
        guestAcks.push(item29.stream, -1);
      } else {
        if (item29.talking) {
          guestAcks.push(item29.stream, item29.inbox.last);
        }
      }
    }
    const reservedLength = JSON.stringify([hostHeader, guestAcks]).length + (this.frame?.length ?? 0) + 30;
    const chunkBatch = this.out.pack(transportLimit3 - reservedLength);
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
      if (!value4 || nowMs - value4.changedAt > presenceLimit1) {
        this.forget(guest, guest2);
      }
    }
    for (const item29 of pagesByPeer.values()) {
      const pageGuestAck = readPageGuestAck(item29.presence);
      const value5 = item29.presence.o;
      const value6 = pageGuestAck?.[0] === this.stream && isPageChunkBatch(value5);
      let result2 = this.guests.get(item29.peer);
      if (result2 && (!value6 || result2.stream !== value5[0])) {
        this.forget(item29.peer, result2);
        result2 = undefined;
      }
      if (!!value6) {
        if (!result2) {
          if (this.guests.size >= presenceValue1 || nowMs - item29.changedAt > presenceLimit1) {
            continue;
          }
          result2 = this.newGuest(value5, item29.origin, pageGuestAck[1], nowMs);
          this.guests.set(item29.peer, result2);
        }
        if (result2.presence !== item29.presence) {
          this.hear(result2, item29.presence, pageGuestAck[1], value5, nowMs);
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
    if (this.known.size > presenceLimit4) {
      for (const item29 of this.known) {
        this.known.delete(item29);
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
    const inputBytes = encodedInput.length <= 2e3 ? transportHelper3(encodedInput) : null;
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
    if (guest.endAt >= 0 && (guest.read >= guest.endAt || nowMs - guest.endedAt > 3e3) || nowMs - guest.readAt > (this.crowded ? presenceLimit2 : presenceLimit1)) {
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
const presenceLimit5 = 8;
const presenceLimit6 = 40;
const presenceLimit7 = 4e3;
const presenceLimit8 = 1e4;
const presenceLimit9 = 600;
const presenceLimit10 = 2500;
const presenceLimit11 = 90;
const presenceLimit12 = 2e3;
const presenceLimit13 = 1200;
const presenceLimit14 = 400;
const presenceLimit15 = 3;
const presenceLimit16 = 1e3;
const presenceLimit17 = 1e3;
const presenceText1 = "Cannot reach other players from here.";
const presenceText2 = "Cancelled.";
// Track peers on the named room channel, refresh public listings every 1000 ms while hosting and finish a requested leave once both host and guest are gone by stopping the ticker, evicting the room and leaving the channel.
class PageRoomChannel {
  constructor(environment, roomCode, channel, publishRoomSummary, removeCachedRoom) {
    this.env = environment;
    this.code = roomCode;
    this.channel = channel;
    this.list = publishRoomSummary;
    this.gone = removeCachedRoom;
    this.pumpedAt = this.offlineAt = environment.now();
    this.ticker = environment.ticker(() => this.pump());
    this.pace();
  }
  pages = new Map();
  ticker;
  me = "";
  origin = "";
  hosting = null;
  guest = null;
  seeker = null;
  copy = null;
  goneAt = 0;
  seenAt = -1 / 0;
  knownAt = -1 / 0;
  released = false;
  onlineAt = -1;
  offlineAt;
  pumpedAt;
  slow = 0;
  speed = 0;
  leaving = false;
  listedAt = -1 / 0;
  offers = 0;
  offeredAt = -1 / 0;
  get taken() {
    return this.findHost(this.env.now()) !== null;
  }
  open(isPublic, handlers) {
    this.hosting = new PageRoomHost(this.env, this.origin, value4 => this.put({
      i: null,
      c: null,
      w: null,
      ...value4
    }), {
      code: this.code,
      isPublic
    });
    this.pace();
    return this.hosting.welcome(handlers);
  }
  join(handlers) {
    this.leaving = false;
    this.seeker?.fail(new Error(presenceText2));
    return new Promise((ok, fail) => {
      this.seeker = {
        ev: handlers,
        since: this.env.now(),
        ok,
        fail
      };
      this.pace();
    });
  }
  leave() {
    this.leaving = true;
    this.copy = null;
    this.seeker?.fail(new Error(presenceText2));
    this.seeker = null;
    queueMicrotask(() => {
      if (this.leaving) {
        this.hosting?.resign();
      }
    });
  }
  put(presencePatch) {
    this.channel.presence(presencePatch).catch(() => {});
  }
  pump() {
    const nowMs = this.env.now();
    const elapsedMs = nowMs - this.pumpedAt;
    this.slow = elapsedMs > presenceLimit14 ? this.slow + 1 : 0;
    this.pumpedAt = nowMs;
    const connected = this.look(nowMs);
    if (connected && elapsedMs > presenceLimit12) {
      this.onlineAt = nowMs;
    }
    if (this.hosting) {
      this.host(this.hosting, nowMs, connected);
    }
    if (this.guest) {
      this.play(this.guest, nowMs, connected);
    }
    if (this.seeker && connected) {
      this.seek(this.seeker, nowMs);
    }
    if (this.leaving && !this.hosting && !this.guest) {
      this.ticker.stop();
      this.gone();
      this.channel.leave().catch(() => {});
      return;
    }
    this.pace();
  }
  pace() {
    const guestPhase = this.guest?.copy?.lobby.phase;
    const intervalMs = this.seeker !== null || this.hosting?.busy || guestPhase === "match" || guestPhase === "results" ? presenceLimit5 : presenceLimit6;
    if (intervalMs !== this.speed) {
      this.speed = intervalMs;
      this.ticker.pace(intervalMs);
    }
  }
  look(nowMs) {
    if (!this.channel.connected()) {
      if (this.onlineAt >= 0) {
        this.onlineAt = -1;
        this.offlineAt = nowMs;
      }
      return false;
    }
    const justConnected = this.onlineAt < 0;
    if (justConnected) {
      this.onlineAt = nowMs;
    }
    const presentPeerIds = new Set();
    for (const item29 of this.channel.peers()) {
      if (item29.isMe) {
        this.me = item29.peer;
        this.origin = item29.by || item29.peer;
        continue;
      }
      if (item29.kind === "agent") {
        continue;
      }
      presentPeerIds.add(item29.peer);
      const value4 = this.pages.get(item29.peer);
      if (value4) {
        if (justConnected || value4.presence !== item29.presence) {
          value4.presence = item29.presence;
          value4.changedAt = nowMs;
        }
      } else {
        this.pages.set(item29.peer, {
          peer: item29.peer,
          origin: item29.by || item29.peer,
          presence: item29.presence,
          changedAt: nowMs
        });
      }
    }
    for (const item30 of this.pages.keys()) {
      if (!presentPeerIds.has(item30)) {
        this.pages.delete(item30);
      }
    }
    return true;
  }
  findHost(nowMs) {
    let bestHost = null;
    for (const item29 of this.pages.values()) {
      const sign = readPageHostAnnouncement(item29.presence);
      if (!(!sign || sign.lastWord || nowMs - item29.changedAt > transportLimit5 || this.copy && sign.epoch < this.copy.epoch)) {
        if (!bestHost || sign.epoch > bestHost.sign.epoch || sign.epoch === bestHost.sign.epoch && item29.peer < bestHost.peer) {
          bestHost = {
            peer: item29.peer,
            sign
          };
        }
      }
    }
    if (bestHost) {
      this.seenAt = nowMs;
    }
    return bestHost;
  }
  host(host, nowMs, connected) {
    const competingHost = connected && !host.leaving ? this.findHost(nowMs) : null;
    if (competingHost && (competingHost.sign.epoch > host.epoch || competingHost.sign.epoch === host.epoch && competingHost.peer < this.me)) {
      host.stop();
    } else {
      if (this.slow >= presenceLimit15 && host.busy && host.heirs) {
        host.resign();
      }
      host.pump(nowMs, connected ? this.pages : null);
    }
    if (nowMs - this.listedAt >= presenceLimit16 || host.over) {
      this.listedAt = nowMs;
      this.list(host.over || host.leaving || !host.room.lobby.isPublic ? null : host.room.summary(), host.room.joinable);
    }
    if (host.over) {
      this.hosting = null;
      this.goneAt = nowMs;
      this.released = host.leaving;
      if (!this.leaving) {
        this.copy = host.copy;
      }
      this.offer(nowMs);
    }
  }
  play(guest, nowMs, connected) {
    if (connected) {
      guest.pump(nowMs, this.pages.get(guest.host));
      const host = this.findHost(nowMs);
      if (host && host.sign.stream !== guest.stream) {
        guest.lose();
      }
    } else {
      if (guest.closing || nowMs - this.offlineAt > presenceLimit12) {
        guest.lose();
      }
    }
    if (guest.copy?.keys && !this.leaving) {
      this.copy = guest.copy;
    }
    if (guest.over) {
      this.guest = null;
      this.goneAt = nowMs;
      this.released = guest.released;
      this.offer(nowMs);
    }
  }
  offer(nowMs) {
    this.offeredAt = nowMs;
    this.put({
      c: this.copy && [this.copy.epoch, transportHelper7(this.copy), ++this.offers],
      w: this.slow >= presenceLimit15 ? 1 : null
    });
  }
  seek(pendingJoin, nowMs) {
    if (this.guest || this.hosting?.leaving) {
      return;
    }
    let connection = null;
    const selectedHost = this.hosting ? null : this.findHost(nowMs);
    if (this.hosting) {
      connection = this.hosting.welcome(pendingJoin.ev);
    } else if (selectedHost) {
      const apply3 = value5 => this.put({
        h: null,
        s: null,
        w: this.slow >= presenceLimit15 ? 1 : null,
        ...value5
      });
      connection = this.guest = new PageGuestConnection(this.env, selectedHost.peer, selectedHost.sign.stream, selectedHost.sign.epoch, this.copy?.keys ?? null, pendingJoin.ev, apply3);
    } else if (this.copy) {
      if (nowMs - this.offeredAt > presenceLimit17) {
        this.offer(nowMs);
      }
      const value4 = (this.released ? 0 : presenceLimit9) + this.rank(this.copy, nowMs) * presenceLimit10;
      if (nowMs - this.onlineAt < presenceLimit13 || nowMs - Math.max(this.goneAt, this.seenAt, this.onlineAt) < value4) {
        return;
      }
      connection = this.carryOn(this.copy).welcome(pendingJoin.ev);
    } else {
      if (this.known) {
        this.knownAt = nowMs;
      }
      if (nowMs - Math.max(pendingJoin.since, this.onlineAt, this.knownAt) <= presenceLimit7) {
        return;
      }
      pendingJoin.fail(new ProtocolController1("missing", `There is no game with the code ${this.code}.`));
    }
    this.seeker = null;
    if (connection) {
      pendingJoin.ok(connection);
    }
  }
  get known() {
    for (const item29 of this.pages.values()) {
      if (readPageHostAnnouncement(item29.presence) || transportHelper5(item29.presence)) {
        return true;
      }
    }
    return false;
  }
  rank(roomCopy, nowMs) {
    const localProgress = transportHelper7(roomCopy);
    const localSlowFlag = this.slow >= presenceLimit15 ? 1 : 0;
    let higherPriorityPeers = 0;
    for (const item29 of this.pages.values()) {
      const value4 = transportHelper5(item29.presence);
      if (!value4 || nowMs - item29.changedAt > transportLimit5) {
        continue;
      }
      const value5 = value4.epoch - roomCopy.epoch || value4.progress - localProgress;
      if (value4.epoch !== roomCopy.epoch || Math.abs(value5) > presenceLimit11) {
        if (value5 > 0) {
          return 1 / 0;
        }
        continue;
      }
      const value6 = item29.presence.w === 1 ? 1 : 0;
      if (value6 < localSlowFlag || value6 === localSlowFlag && item29.peer < this.me) {
        higherPriorityPeers++;
      }
    }
    return higherPriorityPeers;
  }
  lastFrame(roomCopy) {
    if (!roomCopy.start) {
      return null;
    }
    let latestSnapshot = null;
    const considerFrame = value4 => {
      const value5 = value4 && decodeSnapshotPacket(value4);
      if (value5 && value5.match === (roomCopy.start.no & 255) && (!latestSnapshot || value5.tick > latestSnapshot.tick)) {
        latestSnapshot = value5;
      }
    };
    considerFrame(roomCopy.frame);
    for (const {
      presence
    } of this.pages.values()) {
      if (typeof presence.s == "string" && presence.s.length < 6e3 && readPageHostAnnouncement(presence)?.stream === roomCopy.stream) {
        considerFrame(transportHelper3(presence.s));
      }
    }
    return latestSnapshot;
  }
  carryOn(roomCopy) {
    const restoredState = this.lastFrame(roomCopy)?.state ?? null;
    this.copy = null;
    return this.hosting = new PageRoomHost(this.env, this.origin, value4 => this.put({
      i: null,
      c: null,
      w: null,
      ...value4
    }), {
      code: this.code,
      isPublic: roomCopy.lobby.isPublic
    }, {
      lobby: roomCopy.lobby,
      keys: roomCopy.keys,
      start: roomCopy.start,
      state: restoredState,
      epoch: roomCopy.epoch + 1,
      gone: roomCopy.player
    });
  }
}
// Keep the first valid peer listing per code and return up to 60 rooms ordered by joinability and then descending player count so quick entry can select the first joinable room.
function createPageCarrier(pageRoom, environment) {
  const roomsByCode = new Map();
  let activeRoom = null;
  let lastPresenceJson = "null";
  let openGeneration = 0;
  function publishRoomSummary(first, second) {
    const rim = first && [protocolLimit1, first.code, first.players, first.max, first.court, first.phase, first.host, second ? 1 : 0];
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
      if (item.isMe || item.kind === "agent" || !Array.isArray(rim) || rim[0] !== protocolLimit1) {
        continue;
      }
      const room = protocolHelper18({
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
      result = await protocolHelper1(pageRoom.join(`rimlight-${value.toLowerCase()}`), presenceLimit8, environment.after, () => {
        throw new Error("late");
      });
    } catch {
      throw new Error(presenceText1);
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
        length: protocolLimit2
      }, () => protocolText2[environment.random() % protocolText2.length]).join("");
      const value2 = await getOrJoinRoom(value);
      await new Promise(resolve => environment.after(300, resolve));
      if (openGeneration2 !== openGeneration || value2.taken) {
        value2.leave();
        if (openGeneration2 !== openGeneration) {
          throw new Error(presenceText2);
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
        throw new Error(presenceText2);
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
