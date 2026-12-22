// Feed buffer and page-host simulation. See issues 117.

import { matchPhases, neutralCommand, ticksPerSecond } from '../catalog/rules.js'
import { buildRoomMatchConfig, isValidSnapshotState } from './protocol.js'
import { createMatchState, decodeSnapshot, encodeSnapshot } from '../match/state.js'
import { encodeSnapshotPacket, packetsLimit7 } from './packets.js'
import { advanceTick } from '../match/tick.js'

const hostValue1 = 1e3 / ticksPerSecond;
const hostLimit1 = 2;
const hostLimit2 = 250;
const hostLimit3 = 30;
const hostLimit4 = 3e3;
const hostValue2 = 8 * ticksPerSecond;
const hostLimit5 = 12e3;
const hostLimit6 = 100;
const hostLimit7 = 3e3;
const hostLimit8 = 6e3;
const hostLimit9 = 90;
const hostLimit10 = 60;
const hostLimit11 = 3;
const hostLimit12 = 128;
class HostController1 {
  ticks = new Int32Array(hostLimit12).fill(-1);
  frames = Array.from({
    length: hostLimit12
  }, () => ({
    ...neutralCommand
  }));
  used = new Uint16Array(hostLimit12);
  last = {
    ...neutralCommand
  };
  late = 0;
  gap = 0;
  touched = 0;
  now = {
    ...neutralCommand
  };
  put(x, input, z) {
    const value4 = x % hostLimit12;
    if (x > z) {
      this.ticks[value4] = x;
      Object.assign(this.frames[value4], input);
    } else {
      if (z - x < hostLimit12) {
        this.late |= input.buttons & ~this.used[value4];
      }
    }
  }
  take(touched) {
    const value4 = touched % hostLimit12;
    if (this.ticks[value4] === touched) {
      Object.assign(this.last, this.frames[value4]);
      this.gap = 0;
    } else {
      if (++this.gap > hostLimit3) {
        Object.assign(this.last, neutralCommand);
      }
    }
    Object.assign(this.now, this.last);
    this.now.buttons |= this.late;
    this.late = 0;
    this.used[value4] = this.now.buttons;
    if (this.now.mx || this.now.mz || this.now.buttons) {
      this.touched = touched;
    }
  }
  ahead(value4) {
    const items = [];
    for (let index16 = value4 + 1; index16 <= value4 + hostLimit11 && this.ticks[index16 % hostLimit12] === index16; index16++) {
      items.push(this.frames[index16 % hostLimit12]);
    }
    return items;
  }
}
class HostController2 {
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
  constructor(value4) {
    const cfg = buildRoomMatchConfig(value4.start, value4.customs);
    if (!cfg) {
      throw new Error("Unknown athlete in the line-up");
    }
    this.start = value4.start;
    this.cfg = cfg;
    this.epoch = value4.epoch ?? 0;
    this.publish = value4.publish;
    this.maxFrame = value4.maxFrame ?? 1 / 0;
    this.expect = value4.expect ?? 0;
    this.at = value4.now;
    this.heldAt = value4.now;
    let result2 = null;
    if (value4.state) {
      try {
        const value5 = decodeSnapshot(value4.state);
        if (isValidSnapshotState(value5, cfg)) {
          result2 = value5;
        }
      } catch {}
    }
    this.state = result2 ?? createMatchState(cfg);
    this.slots = cfg.slots.map(() => new HostController1());
    this.inputs = this.slots.map(item29 => item29.now);
    if (this.state.phase === matchPhases.GameOver) {
      this.overAt = value4.now;
    }
  }
  join(index16, slots, heardAt) {
    this.feeds.set(index16, {
      index: index16,
      slots,
      loaded: false,
      heardAt,
      ack: this.state.tick,
      last: this.state.tick,
      stamp: 0,
      stampAt: -1,
      at: 0,
      margin: packetsLimit7
    });
  }
  leave(value4) {
    this.feeds.delete(value4);
  }
  input(x, y, z) {
    const value4 = this.feeds.get(x);
    if (!value4 || y.match !== (this.start.no & 255) || y.epoch !== (this.epoch & 255) || y.frames.length && y.players !== value4.slots.length) {
      return;
    }
    value4.loaded = true;
    value4.heardAt = z;
    value4.stamp = y.stamp;
    value4.stampAt = z;
    const tick = this.state.tick;
    if (y.ack > value4.ack && y.ack <= tick) {
      value4.ack = y.ack;
    }
    if (!y.frames.length || y.newest <= value4.last || y.newest > tick + hostLimit9 || this.held) {
      return;
    }
    const ratio = y.frames.length / y.players;
    const maxValue = Math.max(value4.last + 1, y.newest - ratio + 1);
    for (let index16 = maxValue; index16 <= y.newest; index16++) {
      const value5 = (index16 - (y.newest - ratio + 1)) * y.players;
      for (let index17 = 0; index17 < y.players; index17++) {
        this.slots[value4.slots[index17]].put(index16, y.frames[value5 + index17], tick);
      }
    }
    value4.last = y.newest;
    if (maxValue - tick < value4.margin) {
      value4.margin = maxValue - tick;
      value4.at = maxValue;
    }
  }
  update(value4) {
    if (this.done) {
      return;
    }
    const maxValue = Math.max(0, value4 - this.at);
    this.at = value4;
    if (this.held) {
      if (!this.ready(value4)) {
        if (value4 >= this.nextHeld) {
          this.nextHeld = value4 + hostLimit6;
          this.snapshot(value4);
        }
        return;
      }
      this.held = false;
      this.expect = 0;
      this.acc = 0;
    } else if (this.deserted()) {
      this.held = true;
      this.heldAt = value4;
      this.nextHeld = value4;
      return;
    }
    for (this.acc = Math.min(this.acc + maxValue, hostLimit2); this.acc >= hostValue1 - 1e-6;) {
      this.acc -= hostValue1;
      this.tick(value4);
    }
    if (this.overAt >= 0 && value4 - this.overAt > hostLimit8) {
      this.done = true;
    }
  }
  connectedDrivers() {
    return [...this.feeds.values()].filter(item29 => item29.slots.length > 0);
  }
  deserted() {
    return this.cfg.slots.length > 0 && this.connectedDrivers().length === 0;
  }
  ready(value4) {
    if (this.deserted()) {
      return false;
    }
    const values2 = this.cfg.slots.length ? this.connectedDrivers() : [...this.feeds.values()];
    if (!values2.length || values2.length < this.expect && value4 - this.heldAt < hostLimit7) {
      return false;
    }
    return values2.every(item29 => item29.loaded) || value4 - this.heldAt > hostLimit5 && values2.some(item29 => item29.loaded);
  }
  markLive(value4) {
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
      if (item29.loaded && value4 - item29.heardAt < hostLimit4) {
        for (const slot3 of item29.slots) {
          if (tick - this.slots[slot3].touched <= hostValue2) {
            this.state.slots[slot3].live = 1;
          }
        }
      }
    }
  }
  tick(overAt) {
    const state = this.state;
    const value4 = state.tick + 1;
    this.markLive(overAt);
    for (const slot of this.slots) {
      slot.take(value4);
    }
    advanceTick(state, this.cfg, this.inputs, this.events);
    if (state.phase === matchPhases.GameOver && this.overAt < 0) {
      this.overAt = overAt;
    }
    if (value4 % hostLimit1 === 0) {
      this.snapshot(overAt);
    }
  }
  snapshot(value4) {
    const state = this.state;
    if (this.held) {
      this.markLive(value4);
    }
    const echoes = [];
    let tick = state.tick;
    for (const item29 of this.feeds.values()) {
      if (!(item29.stampAt < 0 || value4 - item29.heardAt > 1e3)) {
        tick = Math.min(tick, item29.ack);
        echoes.push({
          index: item29.index,
          stamp: item29.stamp,
          hold: value4 - item29.stampAt,
          last: item29.last,
          at: item29.margin === packetsLimit7 ? item29.last : item29.at,
          margin: item29.margin
        });
        item29.margin = packetsLimit7;
      }
    }
    const maxValue = Math.max(tick, state.tick - hostLimit10);
    let result2 = 0;
    for (; result2 < this.events.length && this.events[result2].tick <= state.tick - hostLimit10 * 2;) {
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

export { HostController2, hostValue2 }
