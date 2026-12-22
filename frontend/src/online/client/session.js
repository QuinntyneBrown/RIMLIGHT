// Estimation, event confirmation, interpolation and prediction. See issues 118, 038.

import { ballModes, matchPhases, neutralCommand, tickSeconds, ticksPerSecond } from '../../catalog/rules.js'
import { EventJournal } from './events.js'
import { ClientClock } from './clock.js'
import { copyState, createMatchState, decodeSnapshot } from '../../match/state.js'
import { driverGraceTicks } from '../host/timing.js'
import { decodeSnapshotPacket, hashEventKey } from '../codec/snapshots.js'
import { maxInputTicks, minResendTicks, noTimingSample } from '../codec/format.js'
import { interpolateState } from './interpolate.js'
import { isValidSnapshotState } from '../protocol/game.js'
import { normalizeCommand } from '../../match/commands.js'
import { advanceTick } from '../../match/tick.js'
import { angleDelta, clamp, smoothstep, wrapAngle } from '../../match/math.js'
import { encodeInputPacket } from '../codec/inputs.js'

const correctionSeconds = .12;
const ballCorrectionSeconds = .08;
const actionCorrectionSeconds = .1;
const athleteCorrectionLimit = 2.5;
const ballCorrectionLimit = 5;
const maxActionOffset = .3;
const maxCorrectionSpeed = 3;
const maxPredictionLead = ticksPerSecond;
const correctionTickLimit = 8;
const maxQueuedSnapshots = 8;
const inputHistoryCapacity = 256;
const reportEveryMs = 66;
const staleEventTicks = 90;
const eventPredictionPolicy = {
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
const newCorrection = () => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  dribble: 0,
  late: 0,
  seq: -1
});
const cycleDelta = (from, to) => {
  const value = to - from;
  if (value > .5) {
    return value - 1;
  }
  if (value < -.5) {
    return value + 1;
  }
  return value;
};
class ClientSession {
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
  log = new EventJournal();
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
  historyTick = new Int32Array(inputHistoryCapacity).fill(-1);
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
    this.clock = new ClientClock(context.rtt, context.localSlots.length === 0);
    this.base = createMatchState(context.cfg);
    this.cur = copyState(this.base);
    this.prev = copyState(this.base);
    this.spare = copyState(this.base);
    this.view = copyState(this.base);
    this.inputs = context.cfg.slots.map(() => ({
      ...neutralCommand
    }));
    this.known = context.cfg.slots.map(() => []);
    this.touched = this.wire.map(() => -driverGraceTicks);
    this.history = Array.from({
      length: inputHistoryCapacity
    }, () => this.wire.map(() => ({
      ...neutralCommand
    })));
    this.slack = this.base.athletes.map(newCorrection);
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
  reconnect(clientIndex) {
    this.index = clientIndex;
    this.epoch = -1;
    this.clockSet = false;
    this.frozen = false;
  }
  freeze() {
    this.frozen = true;
  }
  frame(bytes) {
    if (this.closed) {
      return;
    }
    const value4 = decodeSnapshotPacket(bytes);
    if (!value4 || value4.match !== (this.start.no & 255)) {
      return;
    }
    const latestAt = this.o.now();
    if (value4.epoch !== this.epoch) {
      if (this.epoch >= 0) {
        return;
      }
      this.epoch = value4.epoch;
      this.clockSet = false;
      this.received = 0;
      this.latest = -1;
      this.queue.length = 0;
    }
    this.latestAt = latestAt;
    for (const echoe of value4.echoes) {
      if (echoe.index !== this.index) {
        continue;
      }
      const value5 = (latestAt - echoe.stamp & 65535) - echoe.hold;
      if (value5 < 5e3) {
        this.clock.roundTrip(latestAt, Math.max(0, value5));
      }
      this.received = Math.max(this.received, echoe.last);
      if (this.clockSet && !value4.held && echoe.margin !== noTimingSample) {
        this.clock.arrived(latestAt, echoe.at, echoe.margin);
      }
    }
    for (const event of value4.events) {
      const value6 = this.log.confirm(event.hash, event.e);
      if (!value6 || this.log.settled) {
        this.sworn.push(event.e);
      }
      if (this.sworn.length > 200) {
        this.sworn.shift();
      }
      if (!value6) {
        this.log.add(event.hash, event.e, true);
        this.reported.push(event.e);
        if (this.reported.length > 200) {
          this.reported.shift();
        }
      }
    }
    this.held = value4.held;
    if (value4.held) {
      this.clockSet = false;
      this.latest = value4.tick;
      this.queue.length = 0;
      this.queue.push(value4);
      return;
    }
    if (!this.clockSet) {
      this.clockSet = true;
      this.clock.restart(latestAt, value4.tick);
      this.sampled = Math.min(this.sampled, Math.floor(this.clock.time));
      this.queue.length = 0;
    } else if (this.clock.snapshot(latestAt, value4.tick), value4.tick <= this.latest) {
      return;
    }
    this.latest = value4.tick;
    this.queue.push(value4);
    if (this.queue.length > maxQueuedSnapshots) {
      this.queue.shift();
    }
  }
  advance(deltaSeconds, sampleInput) {
    const now = this.o.now();
    this.out.length = 0;
    this.fade(deltaSeconds);
    if (this.held || !this.clockSet) {
      this.wait(now);
    } else {
      this.play(deltaSeconds, now, sampleInput);
    }
    this.dress();
    return this.out;
  }
  wait(nowMs) {
    const value4 = this.queue.pop();
    this.queue.length = 0;
    if (value4 && this.adopt(value4)) {
      if (Math.abs(value4.tick - this.tick) > correctionTickLimit) {
        this.cut();
      } else {
        this.absorb(this.cur, this.base);
      }
      copyState(this.base, this.cur);
      copyState(this.base, this.prev);
      this.tick = value4.tick;
      this.beginRun();
    }
    this.tell(this.tick);
    this.report(nowMs);
    interpolateState(this.prev, this.cur, 1, this.view);
  }
  play(deltaSeconds, nowMs, sampleInput) {
    const value4 = this.finished && this.silence > 400;
    if (value4) {
      this.clock.time = Math.min(this.clock.time, this.tick) + Math.min(deltaSeconds, .1) * ticksPerSecond;
    } else {
      this.clock.advance(deltaSeconds, nowMs);
    }
    const rounded = Math.floor(this.clock.time);
    const value5 = value4 ? 1 / 0 : this.frozen ? this.tick : this.latest + maxPredictionLead;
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
    this.run(minValue, sampleInput);
    this.tell(minValue);
    if (!value4) {
      if (this.wire.length && this.sampled > this.received && (this.sampled !== this.sent || nowMs >= this.nextReport)) {
        this.sendInput(nowMs);
      } else {
        this.report(nowMs);
      }
    }
    this.probe.lead = this.tick - this.latest;
    interpolateState(this.prev, this.cur, this.tick > rounded ? this.clock.time - rounded : 1, this.view);
  }
  adopt(snapshot) {
    try {
      decodeSnapshot(snapshot.state, this.base);
    } catch {
      return false;
    }
    if (this.base.tick !== snapshot.tick || !isValidSnapshotState(this.base, this.cfg)) {
      copyState(this.cur, this.base);
      this.baseTick = this.tick;
      return false;
    }
    this.baseTick = snapshot.tick;
    this.probe.applied++;
    this.probe.epoch = snapshot.epoch;
    this.wire.forEach((item28, index16) => {
      if (snapshot.tick - this.touched[index16] <= driverGraceTicks) {
        this.base.slots[item28].live = 1;
      }
    });
    this.base.slots.forEach((command, index16) => {
      const values2 = snapshot.ahead.find(item28 => item28.slot === index16)?.frames ?? [];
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
  replay(targetTick) {
    const spare = this.cur;
    const value4 = this.baseTick - this.tick;
    if (value4 > 0 && value4 <= correctionTickLimit) {
      for (let index16 = this.tick + 1; index16 <= this.baseTick; index16++) {
        this.step(spare, index16, null);
      }
    }
    const tick = Math.max(this.baseTick, Math.min(this.tick, targetTick));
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
    if (value4 > correctionTickLimit) {
      this.cut();
    } else {
      this.absorb(spare, cur);
    }
    this.spare = spare;
    this.cur = cur;
    this.tick = tick;
    this.show(this.fresh);
  }
  run(targetTick, sampleInput) {
    this.fresh.length = 0;
    const value4 = this.batch * 2 + 3;
    this.batch += (Math.min(Math.max(0, targetTick - this.tick), ticksPerSecond / 2) - this.batch) * .15;
    for (let tick = this.tick + 1; tick <= targetTick; tick++) {
      if (tick > this.sampled) {
        this.record(tick, targetTick - tick, value4, sampleInput);
      }
      if (tick === targetTick) {
        copyState(this.cur, this.prev);
      }
      this.step(this.cur, tick, this.fresh);
      this.tick = tick;
    }
    this.show(this.fresh);
  }
  record(tick, ageTicks, maxAge, sampleInput) {
    const value4 = this.history[tick % inputHistoryCapacity];
    this.wire.forEach((item28, index16) => {
      const command = Object.assign(value4[index16], normalizeCommand(sampleInput(item28, ageTicks * tickSeconds * 1e3)));
      if (command.mx || command.mz || command.buttons) {
        this.touched[index16] = tick;
      }
    });
    this.historyTick[tick % inputHistoryCapacity] = tick;
    this.sampled = tick;
    this.clock.sent(tick, ageTicks > maxAge);
  }
  step(state, tick, events) {
    for (let index16 = 0; index16 < this.inputs.length; index16++) {
      const values2 = this.known[index16];
      this.inputs[index16] = values2[Math.min(values2.length - 1, Math.max(0, tick - this.baseTick - 1))] ?? neutralCommand;
    }
    const value4 = this.historyTick[tick % inputHistoryCapacity] === tick ? this.history[tick % inputHistoryCapacity] : null;
    this.wire.forEach((item28, index17) => {
      const command = this.inputs[item28] = value4 ? value4[index17] : neutralCommand;
      if (command.mx || command.mz || command.buttons) {
        state.slots[item28].live = 1;
      }
    });
    advanceTick(state, this.cfg, this.inputs, events);
  }
  sendInput(stamp) {
    const value4 = clamp(this.sampled - this.received, minResendTicks, maxInputTicks - 2);
    const frames = [];
    let sampled = this.sampled;
    for (; sampled > this.sampled - value4 + 1 && this.historyTick[(sampled - 1) % inputHistoryCapacity] === sampled - 1;) {
      sampled--;
    }
    for (let index16 = sampled; index16 <= this.sampled; index16++) {
      frames.push(...this.history[index16 % inputHistoryCapacity]);
    }
    this.nextReport = stamp + reportEveryMs;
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
      this.nextReport = stamp + reportEveryMs;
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
  tell(tick) {
    let result2 = 0;
    for (const item28 of this.reported) {
      if (item28.tick > tick) {
        this.reported[result2++] = item28;
      } else {
        if (tick - item28.tick <= staleEventTicks) {
          this.out.push(item28);
        }
      }
    }
    this.reported.length = result2;
  }
  show(events) {
    if (!events.length) {
      return;
    }
    const items = events.map(item28 => hashEventKey(item28.key));
    events.forEach((item28, index16) => this.log.claim(items[index16], item28));
    events.forEach((event, index16) => {
      if (this.log.known(items[index16], event)) {
        return;
      }
      const value4 = event.type === "phase" && (event.k === matchPhases.GameOver || event.k === matchPhases.Scored);
      if ((value4 || eventPredictionPolicy[event.type]) && !this.sure(event)) {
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
      this.log.add(items[index16], event, false);
      this.out.push(event);
    });
  }
  sure(event) {
    const ball = this.base.ball;
    if (event.type === "score" && ball.mode === ballModes.Shot && ball.willScore) {
      return true;
    }
    return eventPredictionPolicy[event.type] === "own" && event.a >= 0 && this.wire.includes(this.cur.athletes[event.a]?.slot ?? -1);
  }
  absorb(predicted, corrected) {
    const probe = this.probe;
    probe.error = probe.ownError = 0;
    for (let index16 = 0; index16 < corrected.athletes.length; index16++) {
      const point = predicted.athletes[index16];
      const point2 = corrected.athletes[index16];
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
      point3.dribble = cycleDelta(0, ((point3.dribble + point.dribble - point2.dribble) % 1 + 1) % 1);
      if (Math.hypot(point3.x, point3.y, point3.z) > athleteCorrectionLimit) {
        point3.x = point3.y = point3.z = point3.yaw = point3.dribble = 0;
      }
      const value4 = point3.seq === point.actSeq ? point3.late : 0;
      point3.late = clamp(point2.act === point.act && point2.actSeq === point.actSeq ? value4 + point2.actT - point.actT : point2.act ? point2.actT : 0, -maxActionOffset, maxActionOffset);
      point3.seq = point2.actSeq;
    }
    const point4 = predicted.ball;
    const point5 = corrected.ball;
    const point6 = this.ballSlack;
    probe.ballError = Math.hypot(point4.x - point5.x, point4.y - point5.y, point4.z - point5.z);
    point6.x += point4.x - point5.x;
    point6.y += point4.y - point5.y;
    point6.z += point4.z - point5.z;
    if (Math.hypot(point6.x, point6.y, point6.z) > ballCorrectionLimit) {
      point6.x = point6.y = point6.z = 0;
    }
  }
  cut() {
    for (const item28 of this.slack) {
      Object.assign(item28, newCorrection());
    }
    this.ballSlack.x = this.ballSlack.y = this.ballSlack.z = 0;
  }
  fade(deltaSeconds) {
    const value4 = Math.exp(-deltaSeconds / correctionSeconds);
    const value5 = Math.exp(-deltaSeconds / ballCorrectionSeconds);
    const value6 = Math.exp(-deltaSeconds / actionCorrectionSeconds);
    for (const item28 of this.slack) {
      item28.x *= value4;
      item28.y *= value4;
      item28.z *= value4;
      item28.yaw *= value5;
      item28.dribble *= value6;
      item28.late *= value6;
    }
    this.ballSlack.x *= value4;
    this.ballSlack.y *= value4;
    this.ballSlack.z *= value4;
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
      const ratio = smoothstep(.03, .12, distance) * Math.min(distance / correctionSeconds, maxCorrectionSpeed) / Math.max(distance, 1e-6);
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

export { ClientSession }
