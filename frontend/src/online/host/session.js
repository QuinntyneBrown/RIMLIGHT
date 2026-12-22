// Feed buffer and page-host simulation. See issues 117.

import { buildRoomMatchConfig, isValidSnapshotState } from '../protocol/game.js'
import { createMatchState, decodeSnapshot, encodeSnapshot } from '../../match/state.js'
import { HostInputBuffer } from './inputs.js'
import { matchPhases } from '../../catalog/rules.js'
import { noTimingSample } from '../codec/format.js'
import { activeDriverMs, driverGraceTicks, eventResendTicks, feedJoinWaitMs, heldSnapshotMs, hostTickMs, loadTimeoutMs, maxCatchUpMs, maxFutureTicks, resultsGraceMs, snapshotEveryTicks } from './timing.js'
import { advanceTick } from '../../match/tick.js'
import { encodeSnapshotPacket } from '../codec/snapshots.js'

// Restore a validated state or start from the seed, wait for loaded feeds, then step the shared simulation at 60 Hz with computer coverage for inactive slots and hold play if all assigned drivers disconnect.
class HostSession {
  start;
  cfg;
  state;
  epoch;
  held = true;
  overAt = -1;
  done = false;
  feeds = new Map();
  slots;
  inputs;
  events = [];
  publish;
  maxFrame;
  at;
  heldAt;
  acc = 0;
  nextHeld = 0;
  expect;
  constructor(options2) {
    const config = buildRoomMatchConfig(options2.start, options2.customs);
    if (!config) {
      throw new Error("Unknown athlete in the line-up");
    }
    this.start = options2.start;
    this.cfg = config;
    this.epoch = options2.epoch ?? 0;
    this.publish = options2.publish;
    this.maxFrame = options2.maxFrame ?? 1 / 0;
    this.expect = options2.expect ?? 0;
    this.at = options2.now;
    this.heldAt = options2.now;
    let restoredState = null;
    if (options2.state) {
      try {
        const value4 = decodeSnapshot(options2.state);
        if (isValidSnapshotState(value4, config)) {
          restoredState = value4;
        }
      } catch {}
    }
    this.state = restoredState ?? createMatchState(config);
    this.slots = config.slots.map(() => new HostInputBuffer());
    this.inputs = this.slots.map(item26 => item26.now);
    if (this.state.phase === matchPhases.GameOver) {
      this.overAt = options2.now;
    }
  }
  join(clientIndex, slots, nowMs) {
    this.feeds.set(clientIndex, {
      index: clientIndex,
      slots,
      loaded: false,
      heardAt: nowMs,
      ack: this.state.tick,
      last: this.state.tick,
      stamp: 0,
      stampAt: -1,
      at: 0,
      margin: noTimingSample
    });
  }
  leave(clientIndex) {
    this.feeds.delete(clientIndex);
  }
  input(clientIndex, packet, nowMs) {
    const feed = this.feeds.get(clientIndex);
    if (!feed || packet.match !== (this.start.no & 255) || packet.epoch !== (this.epoch & 255) || packet.frames.length && packet.players !== feed.slots.length) {
      return;
    }
    feed.loaded = true;
    feed.heardAt = nowMs;
    feed.stamp = packet.stamp;
    feed.stampAt = nowMs;
    const currentTick = this.state.tick;
    if (packet.ack > feed.ack && packet.ack <= currentTick) {
      feed.ack = packet.ack;
    }
    if (!packet.frames.length || packet.newest <= feed.last || packet.newest > currentTick + maxFutureTicks || this.held) {
      return;
    }
    const batchTickCount = packet.frames.length / packet.players;
    const firstNewTick = Math.max(feed.last + 1, packet.newest - batchTickCount + 1);
    for (let index16 = firstNewTick; index16 <= packet.newest; index16++) {
      const value4 = (index16 - (packet.newest - batchTickCount + 1)) * packet.players;
      for (let index17 = 0; index17 < packet.players; index17++) {
        this.slots[feed.slots[index17]].put(index16, packet.frames[value4 + index17], currentTick);
      }
    }
    feed.last = packet.newest;
    if (firstNewTick - currentTick < feed.margin) {
      feed.margin = firstNewTick - currentTick;
      feed.at = firstNewTick;
    }
  }
  update(nowMs) {
    if (this.done) {
      return;
    }
    const elapsedMs = Math.max(0, nowMs - this.at);
    this.at = nowMs;
    if (this.held) {
      if (!this.ready(nowMs)) {
        if (nowMs >= this.nextHeld) {
          this.nextHeld = nowMs + heldSnapshotMs;
          this.snapshot(nowMs);
        }
        return;
      }
      this.held = false;
      this.expect = 0;
      this.acc = 0;
    } else if (this.deserted()) {
      this.held = true;
      this.heldAt = nowMs;
      this.nextHeld = nowMs;
      return;
    }
    for (this.acc = Math.min(this.acc + elapsedMs, maxCatchUpMs); this.acc >= hostTickMs - 1e-6;) {
      this.acc -= hostTickMs;
      this.tick(nowMs);
    }
    if (this.overAt >= 0 && nowMs - this.overAt > resultsGraceMs) {
      this.done = true;
    }
  }
  connectedDrivers() {
    return [...this.feeds.values()].filter(item26 => item26.slots.length > 0);
  }
  deserted() {
    return this.cfg.slots.length > 0 && this.connectedDrivers().length === 0;
  }
  ready(nowMs) {
    if (this.deserted()) {
      return false;
    }
    const eligibleFeeds = this.cfg.slots.length ? this.connectedDrivers() : [...this.feeds.values()];
    if (!eligibleFeeds.length || eligibleFeeds.length < this.expect && nowMs - this.heldAt < feedJoinWaitMs) {
      return false;
    }
    return eligibleFeeds.every(item26 => item26.loaded) || nowMs - this.heldAt > loadTimeoutMs && eligibleFeeds.some(item26 => item26.loaded);
  }
  markLive(nowMs) {
    const {
      tick: currentTick,
      phase
    } = this.state;
    if (phase === matchPhases.Intro || phase === matchPhases.TipOff) {
      for (const slot of this.slots) {
        slot.touched = currentTick;
      }
    }
    for (const slot2 of this.state.slots) {
      slot2.live = 0;
    }
    for (const item26 of this.feeds.values()) {
      if (item26.loaded && nowMs - item26.heardAt < activeDriverMs) {
        for (const slot3 of item26.slots) {
          if (currentTick - this.slots[slot3].touched <= driverGraceTicks) {
            this.state.slots[slot3].live = 1;
          }
        }
      }
    }
  }
  tick(nowMs) {
    const state = this.state;
    const nextTick = state.tick + 1;
    this.markLive(nowMs);
    for (const slot of this.slots) {
      slot.take(nextTick);
    }
    advanceTick(state, this.cfg, this.inputs, this.events);
    if (state.phase === matchPhases.GameOver && this.overAt < 0) {
      this.overAt = nowMs;
    }
    if (nextTick % snapshotEveryTicks === 0) {
      this.snapshot(nowMs);
    }
  }
  snapshot(nowMs) {
    const state = this.state;
    if (this.held) {
      this.markLive(nowMs);
    }
    const echoes = [];
    let oldestAckTick = state.tick;
    for (const item26 of this.feeds.values()) {
      if (!(item26.stampAt < 0 || nowMs - item26.heardAt > 1e3)) {
        oldestAckTick = Math.min(oldestAckTick, item26.ack);
        echoes.push({
          index: item26.index,
          stamp: item26.stamp,
          hold: nowMs - item26.stampAt,
          last: item26.last,
          at: item26.margin === noTimingSample ? item26.last : item26.at,
          margin: item26.margin
        });
        item26.margin = noTimingSample;
      }
    }
    const eventCutoffTick = Math.max(oldestAckTick, state.tick - eventResendTicks);
    let expiredEventCount = 0;
    for (; expiredEventCount < this.events.length && this.events[expiredEventCount].tick <= state.tick - eventResendTicks * 2;) {
      expiredEventCount++;
    }
    if (expiredEventCount) {
      this.events.splice(0, expiredEventCount);
    }
    const aheadInputs = [];
    if (!this.held) {
      this.slots.forEach((item27, slot) => {
        const frames = item27.ahead(state.tick);
        if (frames.length) {
          aheadInputs.push({
            slot,
            frames
          });
        }
      });
    }
    this.publish(encodeSnapshotPacket({
      match: this.start.no,
      epoch: this.epoch,
      tick: state.tick,
      held: this.held,
      echoes,
      ahead: aheadInputs,
      events: this.events.filter(item27 => item27.tick > eventCutoffTick),
      state: encodeSnapshot(state)
    }, this.maxFrame));
  }
}

export { HostSession }
