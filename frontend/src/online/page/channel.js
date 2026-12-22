// Hosting channel and presence coordination. See issues 113, 119.

import { PageRoomHost } from './host.js'
import { pageHostExpiryMs, pageProgress, readPageHostAnnouncement, readPageOffer } from './headers.js'
import { PageGuestConnection } from './guest.js'
import { RoomConnectionError } from '../protocol/timeouts.js'
import { decodeSnapshotPacket } from '../codec/snapshots.js'
import { decodePageBytes } from './chunks.js'

const activePollMs = 8;
const idlePollMs = 40;
const findHostTimeoutMs = 4e3;
const joinPageTimeoutMs = 1e4;
const electionDelayMs = 600;
const candidateDelayMs = 2500;
const candidateTickTolerance = 90;
const offlineGraceMs = 2e3;
const onlineWarmupMs = 1200;
const slowPollMs = 400;
const slowPollLimit = 3;
const listingRefreshMs = 1e3;
const offerRefreshMs = 1e3;
const pageUnreachableMessage = "Cannot reach other players from here.";
const pageCancelledMessage = "Cancelled.";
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
    this.seeker?.fail(new Error(pageCancelledMessage));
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
    this.seeker?.fail(new Error(pageCancelledMessage));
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
    this.slow = elapsedMs > slowPollMs ? this.slow + 1 : 0;
    this.pumpedAt = nowMs;
    const connected = this.look(nowMs);
    if (connected && elapsedMs > offlineGraceMs) {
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
    const intervalMs = this.seeker !== null || this.hosting?.busy || guestPhase === "match" || guestPhase === "results" ? activePollMs : idlePollMs;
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
      if (!(!sign || sign.lastWord || nowMs - item29.changedAt > pageHostExpiryMs || this.copy && sign.epoch < this.copy.epoch)) {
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
      if (this.slow >= slowPollLimit && host.busy && host.heirs) {
        host.resign();
      }
      host.pump(nowMs, connected ? this.pages : null);
    }
    if (nowMs - this.listedAt >= listingRefreshMs || host.over) {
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
      if (guest.closing || nowMs - this.offlineAt > offlineGraceMs) {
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
      c: this.copy && [this.copy.epoch, pageProgress(this.copy), ++this.offers],
      w: this.slow >= slowPollLimit ? 1 : null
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
        w: this.slow >= slowPollLimit ? 1 : null,
        ...value5
      });
      connection = this.guest = new PageGuestConnection(this.env, selectedHost.peer, selectedHost.sign.stream, selectedHost.sign.epoch, this.copy?.keys ?? null, pendingJoin.ev, apply3);
    } else if (this.copy) {
      if (nowMs - this.offeredAt > offerRefreshMs) {
        this.offer(nowMs);
      }
      const value4 = (this.released ? 0 : electionDelayMs) + this.rank(this.copy, nowMs) * candidateDelayMs;
      if (nowMs - this.onlineAt < onlineWarmupMs || nowMs - Math.max(this.goneAt, this.seenAt, this.onlineAt) < value4) {
        return;
      }
      connection = this.carryOn(this.copy).welcome(pendingJoin.ev);
    } else {
      if (this.known) {
        this.knownAt = nowMs;
      }
      if (nowMs - Math.max(pendingJoin.since, this.onlineAt, this.knownAt) <= findHostTimeoutMs) {
        return;
      }
      pendingJoin.fail(new RoomConnectionError("missing", `There is no game with the code ${this.code}.`));
    }
    this.seeker = null;
    if (connection) {
      pendingJoin.ok(connection);
    }
  }
  get known() {
    for (const item29 of this.pages.values()) {
      if (readPageHostAnnouncement(item29.presence) || readPageOffer(item29.presence)) {
        return true;
      }
    }
    return false;
  }
  rank(roomCopy, nowMs) {
    const localProgress = pageProgress(roomCopy);
    const localSlowFlag = this.slow >= slowPollLimit ? 1 : 0;
    let higherPriorityPeers = 0;
    for (const item29 of this.pages.values()) {
      const pageOffer = readPageOffer(item29.presence);
      if (!pageOffer || nowMs - item29.changedAt > pageHostExpiryMs) {
        continue;
      }
      const value4 = pageOffer.epoch - roomCopy.epoch || pageOffer.progress - localProgress;
      if (pageOffer.epoch !== roomCopy.epoch || Math.abs(value4) > candidateTickTolerance) {
        if (value4 > 0) {
          return 1 / 0;
        }
        continue;
      }
      const value5 = item29.presence.w === 1 ? 1 : 0;
      if (value5 < localSlowFlag || value5 === localSlowFlag && item29.peer < this.me) {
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
        considerFrame(decodePageBytes(presence.s));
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

export { PageRoomChannel, joinPageTimeoutMs, pageCancelledMessage, pageUnreachableMessage }
