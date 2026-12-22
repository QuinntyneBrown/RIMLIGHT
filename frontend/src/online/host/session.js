// Feed buffer and page-host simulation. See issues 117.

import { buildRoomMatchConfig, isValidSnapshotState } from '../protocol/game.js'
import { createMatchState, decodeSnapshot, encodeSnapshot } from '../../match/state.js'
import { HostInputBuffer } from './inputs.js'
import { matchPhases } from '../../catalog/rules.js'
import { noTimingSample } from '../codec/format.js'
import { activeDriverMs, driverGraceTicks, eventResendTicks, feedJoinWaitMs, heldSnapshotMs, hostTickMs, loadTimeoutMs, maxCatchUpMs, maxFutureTicks, resultsGraceMs, snapshotEveryTicks } from './timing.js'
import { advanceTick } from '../../match/tick.js'
import { encodeSnapshotPacket } from '../codec/snapshots.js'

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
    const cfg = buildRoomMatchConfig(options2.start, options2.customs);
    if (!cfg) {
      throw new Error("Unknown athlete in the line-up");
    }
    this.start = options2.start;
    this.cfg = cfg;
    this.epoch = options2.epoch ?? 0;
    this.publish = options2.publish;
    this.maxFrame = options2.maxFrame ?? 1 / 0;
    this.expect = options2.expect ?? 0;
    this.at = options2.now;
    this.heldAt = options2.now;
    let result2 = null;
    if (options2.state) {
      try {
        const value4 = decodeSnapshot(options2.state);
        if (isValidSnapshotState(value4, cfg)) {
          result2 = value4;
        }
      } catch {}
    }
    this.state = result2 ?? createMatchState(cfg);
    this.slots = cfg.slots.map(() => new HostInputBuffer());
    this.inputs = this.slots.map(item29 => item29.now);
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
    const value4 = this.feeds.get(clientIndex);
    if (!value4 || packet.match !== (this.start.no & 255) || packet.epoch !== (this.epoch & 255) || packet.frames.length && packet.players !== value4.slots.length) {
      return;
    }
    value4.loaded = true;
    value4.heardAt = nowMs;
    value4.stamp = packet.stamp;
    value4.stampAt = nowMs;
    const tick = this.state.tick;
    if (packet.ack > value4.ack && packet.ack <= tick) {
      value4.ack = packet.ack;
    }
    if (!packet.frames.length || packet.newest <= value4.last || packet.newest > tick + maxFutureTicks || this.held) {
      return;
    }
    const ratio = packet.frames.length / packet.players;
    const maxValue = Math.max(value4.last + 1, packet.newest - ratio + 1);
    for (let index16 = maxValue; index16 <= packet.newest; index16++) {
      const value5 = (index16 - (packet.newest - ratio + 1)) * packet.players;
      for (let index17 = 0; index17 < packet.players; index17++) {
        this.slots[value4.slots[index17]].put(index16, packet.frames[value5 + index17], tick);
      }
    }
    value4.last = packet.newest;
    if (maxValue - tick < value4.margin) {
      value4.margin = maxValue - tick;
      value4.at = maxValue;
    }
  }
  update(nowMs) {
    if (this.done) {
      return;
    }
    const maxValue = Math.max(0, nowMs - this.at);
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
    for (this.acc = Math.min(this.acc + maxValue, maxCatchUpMs); this.acc >= hostTickMs - 1e-6;) {
      this.acc -= hostTickMs;
      this.tick(nowMs);
    }
    if (this.overAt >= 0 && nowMs - this.overAt > resultsGraceMs) {
      this.done = true;
    }
  }
  connectedDrivers() {
    return [...this.feeds.values()].filter(item29 => item29.slots.length > 0);
  }
  deserted() {
    return this.cfg.slots.length > 0 && this.connectedDrivers().length === 0;
  }
  ready(nowMs) {
    if (this.deserted()) {
      return false;
    }
    const values2 = this.cfg.slots.length ? this.connectedDrivers() : [...this.feeds.values()];
    if (!values2.length || values2.length < this.expect && nowMs - this.heldAt < feedJoinWaitMs) {
      return false;
    }
    return values2.every(item29 => item29.loaded) || nowMs - this.heldAt > loadTimeoutMs && values2.some(item29 => item29.loaded);
  }
  markLive(nowMs) {
    const {
      tick,
      phase
    } = this.state;
    if (phase === matchPhases.Intro || phase === matchPhases.TipOff) {
      for (const slot of this.slots) {
        slot.touched = tick;
      }
    }
    for (const slot2 of this.state.slots) {
      slot2.live = 0;
    }
    for (const item29 of this.feeds.values()) {
      if (item29.loaded && nowMs - item29.heardAt < activeDriverMs) {
        for (const slot3 of item29.slots) {
          if (tick - this.slots[slot3].touched <= driverGraceTicks) {
            this.state.slots[slot3].live = 1;
          }
        }
      }
    }
  }
  tick(nowMs) {
    const state = this.state;
    const value4 = state.tick + 1;
    this.markLive(nowMs);
    for (const slot of this.slots) {
      slot.take(value4);
    }
    advanceTick(state, this.cfg, this.inputs, this.events);
    if (state.phase === matchPhases.GameOver && this.overAt < 0) {
      this.overAt = nowMs;
    }
    if (value4 % snapshotEveryTicks === 0) {
      this.snapshot(nowMs);
    }
  }
  snapshot(nowMs) {
    const state = this.state;
    if (this.held) {
      this.markLive(nowMs);
    }
    const echoes = [];
    let tick = state.tick;
    for (const item29 of this.feeds.values()) {
      if (!(item29.stampAt < 0 || nowMs - item29.heardAt > 1e3)) {
        tick = Math.min(tick, item29.ack);
        echoes.push({
          index: item29.index,
          stamp: item29.stamp,
          hold: nowMs - item29.stampAt,
          last: item29.last,
          at: item29.margin === noTimingSample ? item29.last : item29.at,
          margin: item29.margin
        });
        item29.margin = noTimingSample;
      }
    }
    const maxValue = Math.max(tick, state.tick - eventResendTicks);
    let result2 = 0;
    for (; result2 < this.events.length && this.events[result2].tick <= state.tick - eventResendTicks * 2;) {
      result2++;
    }
    if (result2) {
      this.events.splice(0, result2);
    }
    const ahead = [];
    if (!this.held) {
      this.slots.forEach((item30, slot) => {
        const frames = item30.ahead(state.tick);
        if (frames.length) {
          ahead.push({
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
      ahead,
      events: this.events.filter(item30 => item30.tick > maxValue),
      state: encodeSnapshot(state)
    }, this.maxFrame));
  }
}

export { HostSession }
