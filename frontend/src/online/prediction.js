// Estimation, event confirmation, interpolation and prediction. See issues 118, 038.

import { ballModes, matchPhases, neutralCommand, tickSeconds, ticksPerSecond } from '../catalog/rules.js'
import { angleDelta, clamp, lerp, lerpAngle, smoothstep, wrapAngle } from '../match/math.js'
import { copyState, createMatchState, decodeSnapshot } from '../match/state.js'
import { hostValue2 } from './host.js'
import { decodeSnapshotPacket, encodeInputPacket, hashEventKey, packetsLimit5, packetsLimit6, packetsLimit7 } from './packets.js'
import { isValidSnapshotState } from './protocol.js'
import { normalizeCommand } from '../match/commands.js'
import { advanceTick } from '../match/tick.js'

const predictionValue1 = ticksPerSecond / 1e3;
const predictionLimit1 = .03;
const predictionLimit2 = .02;
const predictionLimit3 = 6;
const predictionLimit4 = 1500;
const predictionLimit5 = .06;
const predictionLimit6 = 20;
const predictionLimit7 = .35;
const predictionLimit8 = 2e3;
const predictionLimit9 = 8;
const predictionLimit10 = 8;
const predictionLimit11 = 60;
const predictionLimit12 = 256;
class PredictionController1 {
  constructor(best) {
    this.best = best;
  }
  at = [];
  v = [];
  sorted = null;
  add(first, second) {
    const value4 = this.v.length - 1;
    if (value4 >= 0 && first - this.at[value4] < predictionLimit10) {
      this.v[value4] = this.best(this.v[value4], second);
      this.sorted = null;
      return;
    }
    this.at.push(first);
    this.v.push(second);
    let result2 = 0;
    for (; this.at[result2] < first - predictionLimit8;) {
      result2++;
    }
    if (result2) {
      this.at.splice(0, result2);
      this.v.splice(0, result2);
    }
    this.sorted = null;
  }
  get size() {
    return this.v.length;
  }
  clear() {
    this.at.length = this.v.length = 0;
    this.sorted = null;
  }
  percentile(value4) {
    this.sorted ??= [...this.v].sort((left, right) => left - right);
    const values2 = this.sorted;
    return values2[Math.min(values2.length - 1, Math.max(0, Math.round((values2.length - 1) * value4)))];
  }
}
class PredictionController2 {
  constructor(rtt, watching) {
    this.watching = watching;
    this.rtt = rtt;
  }
  time = 0;
  rtt;
  jitter = -1;
  needed = new PredictionController1(Math.min);
  arrivals = new PredictionController1(Math.max);
  sentOffset = new Float64Array(predictionLimit12);
  offset = 0;
  startedAt = 0;
  at = 0;
  trip = {
    at: -1 / 0,
    ms: 0,
    rtt: 0,
    jitter: 0
  };
  restart(at, second) {
    this.needed.clear();
    this.arrivals.clear();
    this.arrivals.add(at, second - at * predictionValue1);
    this.startedAt = this.at = at;
    this.time = this.goal(at);
    this.offset = this.time - at * predictionValue1;
  }
  sent(first, second) {
    this.sentOffset[first % predictionLimit12] = second ? NaN : this.offset;
  }
  snapshot(first, second) {
    this.arrivals.add(first, second - first * predictionValue1);
  }
  roundTrip(at, second) {
    const trip = this.trip;
    if (at - trip.at < predictionLimit10) {
      if (second >= trip.ms) {
        return;
      }
      this.rtt = trip.rtt;
      this.jitter = trip.jitter;
    } else {
      trip.at = at;
      trip.rtt = this.rtt;
      trip.jitter = this.jitter;
    }
    trip.ms = second;
    if (this.jitter < 0) {
      this.rtt = second;
      this.jitter = second * .1;
      return;
    }
    const value4 = clamp(second - this.rtt, -predictionLimit11, predictionLimit11);
    this.jitter += (Math.abs(value4) - this.jitter) * .08;
    this.rtt += value4 * .08;
  }
  arrived(x, y, z) {
    const value4 = this.sentOffset[y % predictionLimit12];
    if (!Number.isNaN(value4)) {
      this.needed.add(x, value4 + 1 - z);
    }
  }
  goal(value4) {
    const value5 = value4 * predictionValue1;
    if (this.watching) {
      return value5 + this.arrivals.percentile(.1) + 1;
    }
    const value6 = this.arrivals.percentile(.9) + this.rtt * predictionValue1 + 1.5 + predictionLimit7;
    if (this.needed.size < predictionLimit9) {
      return value5 + value6;
    }
    const value7 = this.needed.percentile(.95) + predictionLimit7;
    if (Math.abs(value7 - value6) < 20) {
      return value5 + value7;
    }
    this.needed.clear();
    return value5 + value6;
  }
  advance(first, at) {
    const value4 = at - this.at;
    this.at = at;
    const value5 = first > predictionLimit5 || value4 > first * 1e3 + predictionLimit6 ? value4 * predictionValue1 : first * ticksPerSecond;
    const time = this.goal(at);
    const value6 = time - (this.time + value5);
    const matches = at - this.startedAt < predictionLimit4;
    if (value6 > (matches ? 2 : predictionLimit3) || value6 < (matches ? -4 : -30)) {
      this.time = time;
    } else {
      this.time += value5 * (1 + clamp(value6 * predictionLimit2, -predictionLimit1, predictionLimit1));
    }
    this.offset = this.time - at * predictionValue1;
  }
}
const predictionLimit13 = 12;
const predictionLimit14 = 45;
const predictionLimit15 = 240;
class PredictionController3 {
  entries = [];
  byHash = new Map();
  run = 0;
  base = 0;
  settled = false;
  beginRun(base) {
    this.run++;
    this.base = base;
    if (this.entries.length && this.entries[0].tick < base - predictionLimit15) {
      this.entries = this.entries.filter(item29 => item29.tick >= base - predictionLimit15);
      this.byHash = new Map(this.entries.map(item29 => [item29.hash, item29]));
    }
  }
  claim(first, second) {
    const value4 = this.exact(first, second);
    if (value4) {
      value4.run = this.run;
    }
  }
  known(first, second) {
    const value4 = this.exact(first, second);
    if (value4) {
      value4.run = this.run;
      return true;
    }
    const value5 = this.nearest(second, value6 => value6.run !== this.run && !(value6.confirmed && value6.tick <= this.base));
    if (value5) {
      value5.run = this.run;
      return true;
    }
    return false;
  }
  confirm(first, second) {
    const value4 = this.exact(first, second) ?? this.nearest(second, value5 => !value5.confirmed);
    this.settled = !!value4 && !value4.confirmed;
    if (value4) {
      if (!value4.confirmed) {
        value4.confirmed = true;
        value4.tick = second.tick;
        this.byHash.set(first, value4);
      }
      return true;
    }
    return false;
  }
  add(hash, event, confirmed) {
    const event2 = {
      hash,
      type: event.type,
      a: event.a,
      tick: event.tick,
      confirmed,
      run: this.run
    };
    this.entries.push(event2);
    this.byHash.set(hash, event2);
  }
  exact(first, second) {
    const value4 = this.byHash.get(first);
    if (value4 && Math.abs(value4.tick - second.tick) <= predictionLimit14) {
      return value4;
    }
    return undefined;
  }
  nearest(event, callback) {
    let result2 = null;
    let result3 = predictionLimit13 + 1;
    for (let index16 = this.entries.length - 1; index16 >= 0; index16--) {
      const event2 = this.entries[index16];
      const value4 = Math.abs(event2.tick - event.tick);
      if (value4 < result3 && event2.type === event.type && event2.a === event.a && callback(event2)) {
        result2 = event2;
        result3 = value4;
      }
    }
    return result2;
  }
}
const predictionLimit16 = .8;
const predictionLimit17 = 1.4;
const predictionLimit18 = 30;
function predictionHelper1(x, y, z) {
  let result = y - x;
  if (result < -.5) {
    result += 1;
  } else {
    if (result > .5) {
      result -= 1;
    }
  }
  const value = x + result * z;
  return value - Math.floor(value);
}
function predictionHelper2(athlete, athlete2, value, value2, value3, athlete3) {
  const dx = athlete2.x - athlete.x;
  const dy = athlete2.y - athlete.y;
  const dz = athlete2.z - athlete.z;
  if (dx * dx + dy * dy + dz * dz < value3 * value3) {
    athlete3.x = athlete.x + dx * value;
    athlete3.y = athlete.y + dy * value;
    athlete3.z = athlete.z + dz * value;
    athlete3.vx = lerp(athlete.vx, athlete2.vx, value);
    athlete3.vy = lerp(athlete.vy, athlete2.vy, value);
    athlete3.vz = lerp(athlete.vz, athlete2.vz, value);
  }
  athlete3.yaw = lerpAngle(athlete.yaw, athlete2.yaw, value);
  athlete3.turbo = lerp(athlete.turbo, athlete2.turbo, value);
  athlete3.dribble = predictionHelper1(athlete.dribble, athlete2.dribble, value);
  athlete3.actT = athlete.actSeq === athlete2.actSeq && athlete.act === athlete2.act ? lerp(athlete.actT, athlete2.actT, value) : Math.max(0, athlete2.actT - value2);
}
function predictionHelper3(ball, ball2, value, value2, value3, ball3) {
  const dx = ball2.x - ball.x;
  const dy = ball2.y - ball.y;
  const dz = ball2.z - ball.z;
  if (dx * dx + dy * dy + dz * dz < value3 * value3) {
    ball3.x = ball.x + dx * value;
    ball3.y = ball.y + dy * value;
    ball3.z = ball.z + dz * value;
    if (ball.mode === ball2.mode) {
      ball3.vx = lerp(ball.vx, ball2.vx, value);
      ball3.vy = lerp(ball.vy, ball2.vy, value);
      ball3.vz = lerp(ball.vz, ball2.vz, value);
    }
  }
  ball3.t = ball.mode === ball2.mode && ball2.t >= ball.t ? lerp(ball.t, ball2.t, value) : Math.max(0, ball2.t - value2);
}
function interpolateState(state, state2, z, state3) {
  copyState(state2, state3);
  if (z >= 1 || state.athletes.length !== state2.athletes.length) {
    return;
  }
  const value = z > 0 ? z : 0;
  const maxValue = Math.max(0, state2.time - state.time);
  const value2 = (1 - value) * maxValue;
  state3.time = state2.time - value2;
  state3.phaseT = state.phase === state2.phase && state2.phaseT >= state.phaseT ? lerp(state.phaseT, state2.phaseT, value) : Math.max(0, state2.phaseT - value2);
  if (state2.shotClock <= state.shotClock) {
    state3.shotClock = lerp(state.shotClock, state2.shotClock, value);
  }
  if (state2.lightsTeam === state.lightsTeam && state2.lightsT <= state.lightsT) {
    state3.lightsT = lerp(state.lightsT, state2.lightsT, value);
  }
  if (state2.powTeam === state.powTeam && state2.powT <= state.powT) {
    state3.powT = lerp(state.powT, state2.powT, value);
  }
  state3.slow = lerp(state.slow, state2.slow, value);
  for (let index = 0; index < 2; index++) {
    state3.volt[index] = lerp(state.volt[index], state2.volt[index], value);
    state3.charge[index] = lerp(state.charge[index], state2.charge[index], value);
  }
  const value3 = predictionLimit18 * maxValue;
  for (let index2 = 0; index2 < state2.athletes.length; index2++) {
    predictionHelper2(state.athletes[index2], state2.athletes[index2], value, value2, predictionLimit16 + value3, state3.athletes[index2]);
  }
  predictionHelper3(state.ball, state2.ball, value, value2, predictionLimit17 + value3, state3.ball);
}
const predictionLimit19 = .12;
const predictionLimit20 = .08;
const predictionLimit21 = .1;
const predictionLimit22 = 2.5;
const predictionLimit23 = 5;
const predictionLimit24 = .3;
const predictionLimit25 = 3;
const predictionValue2 = ticksPerSecond;
const predictionLimit26 = 8;
const predictionLimit27 = 8;
const predictionLimit28 = 256;
const predictionLimit29 = 66;
const predictionLimit30 = 90;
const predictionSettings1 = {
  score: "own",
  lightsOut: "own",
  special: "own",
  poster: "own",
  steal: "always",
  block: "always",
  intercept: "always",
  turnover: "always",
  ankles: "always",
  lightsOn: "always",
  specialEnd: "always",
  win: "always",
  gamePoint: "always",
  shotClock: "always",
  voltFull: "always",
  chargeBank: "always"
};
const predictionHelper4 = () => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  dribble: 0,
  late: 0,
  seq: -1
});
const predictionHelper5 = (first, second) => {
  const value = second - first;
  if (value > .5) {
    return value - 1;
  }
  if (value < -.5) {
    return value + 1;
  }
  return value;
};
class PredictionController4 {
  cfg;
  localSlots;
  view;
  online = true;
  start;
  probe = {
    lead: 0,
    error: 0,
    ownError: 0,
    ballError: 0,
    applied: 0,
    epoch: -1
  };
  finished = false;
  o;
  clock;
  log = new PredictionController3();
  wire;
  index;
  epoch = -1;
  base;
  baseTick = 0;
  cur;
  prev;
  spare;
  tick = 0;
  queue = [];
  latest = 0;
  latestAt = -1 / 0;
  held = true;
  clockSet = false;
  inputs;
  history;
  historyTick = new Int32Array(predictionLimit28).fill(-1);
  sampled = 0;
  touched;
  batch = 1;
  sent = 0;
  received = 0;
  nextReport = 0;
  known;
  slack;
  ballSlack = {
    x: 0,
    y: 0,
    z: 0
  };
  secret = {
    score: false,
    lights: false,
    over: false
  };
  frozen = false;
  out = [];
  fresh = [];
  reported = [];
  sworn = [];
  told = [];
  closed = false;
  constructor(context) {
    this.o = context;
    this.start = context.start;
    this.cfg = context.cfg;
    this.localSlots = context.localSlots;
    this.wire = [...context.localSlots].sort((left, right) => left - right);
    this.index = context.index;
    this.clock = new PredictionController2(context.rtt, context.localSlots.length === 0);
    this.base = createMatchState(context.cfg);
    this.cur = copyState(this.base);
    this.prev = copyState(this.base);
    this.spare = copyState(this.base);
    this.view = copyState(this.base);
    this.inputs = context.cfg.slots.map(() => ({
      ...neutralCommand
    }));
    this.known = context.cfg.slots.map(() => []);
    this.touched = this.wire.map(() => -hostValue2);
    this.history = Array.from({
      length: predictionLimit28
    }, () => this.wire.map(() => ({
      ...neutralCommand
    })));
    this.slack = this.base.athletes.map(predictionHelper4);
  }
  get ping() {
    return Math.round(this.clock.rtt);
  }
  get jitter() {
    return Math.max(0, this.clock.jitter);
  }
  get waiting() {
    return this.held && !this.finished;
  }
  get official() {
    return this.base;
  }
  news() {
    [this.sworn, this.told] = [this.told, this.sworn];
    this.sworn.length = 0;
    return this.told;
  }
  get silence() {
    return this.o.now() - this.latestAt;
  }
  setPaused() {
    return false;
  }
  dispose() {
    this.closed = true;
  }
  reconnect(index16) {
    this.index = index16;
    this.epoch = -1;
    this.clockSet = false;
    this.frozen = false;
  }
  freeze() {
    this.frozen = true;
  }
  frame(value4) {
    if (this.closed) {
      return;
    }
    const value5 = decodeSnapshotPacket(value4);
    if (!value5 || value5.match !== (this.start.no & 255)) {
      return;
    }
    const latestAt = this.o.now();
    if (value5.epoch !== this.epoch) {
      if (this.epoch >= 0) {
        return;
      }
      this.epoch = value5.epoch;
      this.clockSet = false;
      this.received = 0;
      this.latest = -1;
      this.queue.length = 0;
    }
    this.latestAt = latestAt;
    for (const echoe of value5.echoes) {
      if (echoe.index !== this.index) {
        continue;
      }
      const value6 = (latestAt - echoe.stamp & 65535) - echoe.hold;
      if (value6 < 5e3) {
        this.clock.roundTrip(latestAt, Math.max(0, value6));
      }
      this.received = Math.max(this.received, echoe.last);
      if (this.clockSet && !value5.held && echoe.margin !== packetsLimit7) {
        this.clock.arrived(latestAt, echoe.at, echoe.margin);
      }
    }
    for (const event of value5.events) {
      const value7 = this.log.confirm(event.hash, event.e);
      if (!value7 || this.log.settled) {
        this.sworn.push(event.e);
      }
      if (this.sworn.length > 200) {
        this.sworn.shift();
      }
      if (!value7) {
        this.log.add(event.hash, event.e, true);
        this.reported.push(event.e);
        if (this.reported.length > 200) {
          this.reported.shift();
        }
      }
    }
    this.held = value5.held;
    if (value5.held) {
      this.clockSet = false;
      this.latest = value5.tick;
      this.queue.length = 0;
      this.queue.push(value5);
      return;
    }
    if (!this.clockSet) {
      this.clockSet = true;
      this.clock.restart(latestAt, value5.tick);
      this.sampled = Math.min(this.sampled, Math.floor(this.clock.time));
      this.queue.length = 0;
    } else if (this.clock.snapshot(latestAt, value5.tick), value5.tick <= this.latest) {
      return;
    }
    this.latest = value5.tick;
    this.queue.push(value5);
    if (this.queue.length > predictionLimit27) {
      this.queue.shift();
    }
  }
  advance(first, second) {
    const now = this.o.now();
    this.out.length = 0;
    this.fade(first);
    if (this.held || !this.clockSet) {
      this.wait(now);
    } else {
      this.play(first, now, second);
    }
    this.dress();
    return this.out;
  }
  wait(value4) {
    const value5 = this.queue.pop();
    this.queue.length = 0;
    if (value5 && this.adopt(value5)) {
      if (Math.abs(value5.tick - this.tick) > predictionLimit26) {
        this.cut();
      } else {
        this.absorb(this.cur, this.base);
      }
      copyState(this.base, this.cur);
      copyState(this.base, this.prev);
      this.tick = value5.tick;
      this.beginRun();
    }
    this.tell(this.tick);
    this.report(value4);
    interpolateState(this.prev, this.cur, 1, this.view);
  }
  play(x, y, z) {
    const value4 = this.finished && this.silence > 400;
    if (value4) {
      this.clock.time = Math.min(this.clock.time, this.tick) + Math.min(x, .1) * ticksPerSecond;
    } else {
      this.clock.advance(x, y);
    }
    const rounded = Math.floor(this.clock.time);
    const value5 = value4 ? 1 / 0 : this.frozen ? this.tick : this.latest + predictionValue2;
    const minValue = Math.min(rounded + 1, value5);
    let result2 = null;
    for (; this.queue.length && this.queue[0].tick < minValue;) {
      result2 = this.queue.shift();
    }
    if (result2 && this.adopt(result2)) {
      this.replay(minValue);
    } else {
      if (this.tick > minValue && this.baseTick < minValue) {
        this.replay(minValue);
      }
    }
    this.run(minValue, z);
    this.tell(minValue);
    if (!value4) {
      if (this.wire.length && this.sampled > this.received && (this.sampled !== this.sent || y >= this.nextReport)) {
        this.sendInput(y);
      } else {
        this.report(y);
      }
    }
    this.probe.lead = this.tick - this.latest;
    interpolateState(this.prev, this.cur, this.tick > rounded ? this.clock.time - rounded : 1, this.view);
  }
  adopt(value4) {
    try {
      decodeSnapshot(value4.state, this.base);
    } catch {
      return false;
    }
    if (this.base.tick !== value4.tick || !isValidSnapshotState(this.base, this.cfg)) {
      copyState(this.cur, this.base);
      this.baseTick = this.tick;
      return false;
    }
    this.baseTick = value4.tick;
    this.probe.applied++;
    this.probe.epoch = value4.epoch;
    this.wire.forEach((item29, index16) => {
      if (value4.tick - this.touched[index16] <= hostValue2) {
        this.base.slots[item29].live = 1;
      }
    });
    this.base.slots.forEach((command, index16) => {
      const values2 = value4.ahead.find(item29 => item29.slot === index16)?.frames ?? [];
      this.known[index16] = values2.length ? values2 : [{
        mx: command.mx,
        mz: command.mz,
        ax: command.ax,
        az: command.az,
        buttons: command.buttons
      }];
    });
    return true;
  }
  beginRun() {
    this.log.beginRun(this.baseTick);
    this.secret.score = this.secret.lights = this.secret.over = false;
  }
  replay(value4) {
    const spare = this.cur;
    const value5 = this.baseTick - this.tick;
    if (value5 > 0 && value5 <= predictionLimit26) {
      for (let index16 = this.tick + 1; index16 <= this.baseTick; index16++) {
        this.step(spare, index16, null);
      }
    }
    const tick = Math.max(this.baseTick, Math.min(this.tick, value4));
    const cur = this.spare;
    copyState(this.base, cur);
    this.beginRun();
    this.fresh.length = 0;
    for (let index17 = this.baseTick + 1; index17 <= tick; index17++) {
      if (index17 === tick) {
        copyState(cur, this.prev);
      }
      this.step(cur, index17, this.fresh);
    }
    if (value5 > predictionLimit26) {
      this.cut();
    } else {
      this.absorb(spare, cur);
    }
    this.spare = spare;
    this.cur = cur;
    this.tick = tick;
    this.show(this.fresh);
  }
  run(first, second) {
    this.fresh.length = 0;
    const value4 = this.batch * 2 + 3;
    this.batch += (Math.min(Math.max(0, first - this.tick), ticksPerSecond / 2) - this.batch) * .15;
    for (let tick = this.tick + 1; tick <= first; tick++) {
      if (tick > this.sampled) {
        this.record(tick, first - tick, value4, second);
      }
      if (tick === first) {
        copyState(this.cur, this.prev);
      }
      this.step(this.cur, tick, this.fresh);
      this.tick = tick;
    }
    this.show(this.fresh);
  }
  record(x, y, z, callback) {
    const value4 = this.history[x % predictionLimit28];
    this.wire.forEach((item29, index16) => {
      const command = Object.assign(value4[index16], normalizeCommand(callback(item29, y * tickSeconds * 1e3)));
      if (command.mx || command.mz || command.buttons) {
        this.touched[index16] = x;
      }
    });
    this.historyTick[x % predictionLimit28] = x;
    this.sampled = x;
    this.clock.sent(x, y > z);
  }
  step(x, y, z) {
    for (let index16 = 0; index16 < this.inputs.length; index16++) {
      const values2 = this.known[index16];
      this.inputs[index16] = values2[Math.min(values2.length - 1, Math.max(0, y - this.baseTick - 1))] ?? neutralCommand;
    }
    const value4 = this.historyTick[y % predictionLimit28] === y ? this.history[y % predictionLimit28] : null;
    this.wire.forEach((item29, index17) => {
      const command = this.inputs[item29] = value4 ? value4[index17] : neutralCommand;
      if (command.mx || command.mz || command.buttons) {
        x.slots[item29].live = 1;
      }
    });
    advanceTick(x, this.cfg, this.inputs, z);
  }
  sendInput(stamp) {
    const value4 = clamp(this.sampled - this.received, packetsLimit6, packetsLimit5 - 2);
    const frames = [];
    let sampled = this.sampled;
    for (; sampled > this.sampled - value4 + 1 && this.historyTick[(sampled - 1) % predictionLimit28] === sampled - 1;) {
      sampled--;
    }
    for (let index16 = sampled; index16 <= this.sampled; index16++) {
      frames.push(...this.history[index16 % predictionLimit28]);
    }
    this.nextReport = stamp + predictionLimit29;
    this.sent = this.sampled;
    this.o.send(encodeInputPacket({
      match: this.start.no,
      epoch: this.epoch,
      stamp,
      ack: Math.max(0, this.latest),
      newest: this.sampled,
      players: this.wire.length,
      frames
    }));
  }
  report(stamp) {
    if (!(stamp < this.nextReport || this.epoch < 0)) {
      this.nextReport = stamp + predictionLimit29;
      this.o.send(encodeInputPacket({
        match: this.start.no,
        epoch: this.epoch,
        stamp,
        ack: Math.max(0, this.latest),
        newest: 0,
        players: this.wire.length,
        frames: []
      }));
    }
  }
  tell(value4) {
    let result2 = 0;
    for (const item29 of this.reported) {
      if (item29.tick > value4) {
        this.reported[result2++] = item29;
      } else {
        if (value4 - item29.tick <= predictionLimit30) {
          this.out.push(item29);
        }
      }
    }
    this.reported.length = result2;
  }
  show(items) {
    if (!items.length) {
      return;
    }
    const items2 = items.map(item29 => hashEventKey(item29.key));
    items.forEach((item29, index16) => this.log.claim(items2[index16], item29));
    items.forEach((event, index16) => {
      if (this.log.known(items2[index16], event)) {
        return;
      }
      const value4 = event.type === "phase" && (event.k === matchPhases.GameOver || event.k === matchPhases.Scored);
      if ((value4 || predictionSettings1[event.type]) && !this.sure(event)) {
        if (event.type === "score") {
          this.secret.score = true;
        } else {
          if (event.type === "lightsOut" || event.type === "lightsOn" || event.type === "special" || event.type === "specialEnd") {
            this.secret.lights = true;
          } else {
            if (event.type === "win" || value4 && event.k === matchPhases.GameOver) {
              this.secret.over = true;
            }
          }
        }
        return;
      }
      this.log.add(items2[index16], event, false);
      this.out.push(event);
    });
  }
  sure(event) {
    const ball = this.base.ball;
    if (event.type === "score" && ball.mode === ballModes.Shot && ball.willScore) {
      return true;
    }
    return predictionSettings1[event.type] === "own" && event.a >= 0 && this.wire.includes(this.cur.athletes[event.a]?.slot ?? -1);
  }
  absorb(state, state2) {
    const probe = this.probe;
    probe.error = probe.ownError = 0;
    for (let index16 = 0; index16 < state2.athletes.length; index16++) {
      const point = state.athletes[index16];
      const point2 = state2.athletes[index16];
      const point3 = this.slack[index16];
      const distance = Math.hypot(point.x - point2.x, point.y - point2.y, point.z - point2.z);
      probe.error = Math.max(probe.error, distance);
      if (point2.slot >= 0 && this.wire.includes(point2.slot)) {
        probe.ownError = Math.max(probe.ownError, distance);
      }
      point3.x += point.x - point2.x;
      point3.y += point.y - point2.y;
      point3.z += point.z - point2.z;
      point3.yaw = wrapAngle(point3.yaw + angleDelta(point2.yaw, point.yaw));
      point3.dribble = predictionHelper5(0, ((point3.dribble + point.dribble - point2.dribble) % 1 + 1) % 1);
      if (Math.hypot(point3.x, point3.y, point3.z) > predictionLimit22) {
        point3.x = point3.y = point3.z = point3.yaw = point3.dribble = 0;
      }
      const value4 = point3.seq === point.actSeq ? point3.late : 0;
      point3.late = clamp(point2.act === point.act && point2.actSeq === point.actSeq ? value4 + point2.actT - point.actT : point2.act ? point2.actT : 0, -predictionLimit24, predictionLimit24);
      point3.seq = point2.actSeq;
    }
    const point4 = state.ball;
    const point5 = state2.ball;
    const point6 = this.ballSlack;
    probe.ballError = Math.hypot(point4.x - point5.x, point4.y - point5.y, point4.z - point5.z);
    point6.x += point4.x - point5.x;
    point6.y += point4.y - point5.y;
    point6.z += point4.z - point5.z;
    if (Math.hypot(point6.x, point6.y, point6.z) > predictionLimit23) {
      point6.x = point6.y = point6.z = 0;
    }
  }
  cut() {
    for (const item29 of this.slack) {
      Object.assign(item29, predictionHelper4());
    }
    this.ballSlack.x = this.ballSlack.y = this.ballSlack.z = 0;
  }
  fade(value4) {
    const value5 = Math.exp(-value4 / predictionLimit19);
    const value6 = Math.exp(-value4 / predictionLimit20);
    const value7 = Math.exp(-value4 / predictionLimit21);
    for (const item29 of this.slack) {
      item29.x *= value5;
      item29.y *= value5;
      item29.z *= value5;
      item29.yaw *= value6;
      item29.dribble *= value7;
      item29.late *= value7;
    }
    this.ballSlack.x *= value5;
    this.ballSlack.y *= value5;
    this.ballSlack.z *= value5;
  }
  dress() {
    const state = this.view;
    for (let index16 = 0; index16 < state.athletes.length; index16++) {
      const athlete = state.athletes[index16];
      const point = this.slack[index16];
      athlete.x += point.x;
      athlete.y = Math.max(0, athlete.y + point.y);
      athlete.z += point.z;
      athlete.yaw = wrapAngle(athlete.yaw + point.yaw);
      athlete.dribble = (athlete.dribble + point.dribble + 1) % 1;
      const distance = Math.hypot(point.x, point.z);
      const ratio = smoothstep(.03, .12, distance) * Math.min(distance / predictionLimit19, predictionLimit25) / Math.max(distance, 1e-6);
      athlete.vx -= point.x * ratio;
      athlete.vz -= point.z * ratio;
      if (athlete.actSeq === point.seq) {
        athlete.actT = clamp(athlete.actT - point.late, 0, athlete.act ? Math.max(athlete.actDur, athlete.actT) : 1 / 0);
      }
    }
    state.ball.x += this.ballSlack.x;
    state.ball.y = Math.max(0, state.ball.y + this.ballSlack.y);
    state.ball.z += this.ballSlack.z;
    const state2 = this.base;
    if (this.secret.score) {
      state.score[0] = state2.score[0];
      state.score[1] = state2.score[1];
      state.run[0] = state2.run[0];
      state.run[1] = state2.run[1];
      state.scorer = state2.scorer;
      state.assister = state2.assister;
      state.lastPoints = state2.lastPoints;
    }
    if (this.secret.lights) {
      state.lightsTeam = state2.lightsTeam;
      state.lightsT = state2.lightsT;
      state.powTeam = state2.powTeam;
      state.powKind = state2.powKind;
      state.powT = state2.powT;
    }
    if (this.secret.score && state.phase === matchPhases.Scored || (this.secret.over || this.secret.score) && state.phase === matchPhases.GameOver) {
      state.phase = state2.phase;
      state.phaseT = state2.phaseT;
      state.winner = state2.winner;
    }
  }
}

export { PredictionController4, interpolateState }
