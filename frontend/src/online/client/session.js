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
// Limit normal prediction to one second (60 ticks) beyond the latest received snapshot, with separate limits for frozen play and postgame silence.
const maxPredictionLead = ticksPerSecond;
// Clear correction offsets for forward jumps over eight ticks during resimulation or jumps in either direction over eight ticks while waiting.
const correctionTickLimit = 8;
// Drop the oldest pending snapshot when the running queue exceeds eight entries, after processing echoes and event confirmations.
const maxQueuedSnapshots = 8;
// Reuse 256 rows of local input in sorted slot order and check the stored tick before replay or retransmission to reject overwritten frames.
const inputHistoryCapacity = 256;
const reportEveryMs = 66;
const staleEventTicks = 90;
// Defer 'always' events until confirmation, allow 'own' events for local athletes and allow a score for any shooter when the authoritative shot is marked to go in.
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
// Initialize or reset per-athlete position, yaw, dribble and action timing offsets with no matching action sequence.
const newCorrection = () => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  dribble: 0,
  late: 0,
  seq: -1
});
// Wrap the signed difference between dribble phases to at most half a cycle so a correction can cross the cycle boundary.
const cycleDelta = (from, to) => {
  const delta = to - from;
  if (delta > .5) {
    return delta - 1;
  }
  if (delta < -.5) {
    return delta + 1;
  }
  return delta;
};
// Batch local input, resimulate from validated snapshots with stored local and remote frames, smooth the view and deliver confirmed news separately from visible events to avoid repeating effects.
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
  constructor(options2) {
    this.o = options2;
    this.start = options2.start;
    this.cfg = options2.cfg;
    this.localSlots = options2.localSlots;
    this.wire = [...options2.localSlots].sort((left, right) => left - right);
    this.index = options2.index;
    this.clock = new ClientClock(options2.rtt, options2.localSlots.length === 0);
    this.base = createMatchState(options2.cfg);
    this.cur = copyState(this.base);
    this.prev = copyState(this.base);
    this.spare = copyState(this.base);
    this.view = copyState(this.base);
    this.inputs = options2.cfg.slots.map(() => ({
      ...neutralCommand
    }));
    this.known = options2.cfg.slots.map(() => []);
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
    const snapshot = decodeSnapshotPacket(bytes);
    if (!snapshot || snapshot.match !== (this.start.no & 255)) {
      return;
    }
    const nowMs = this.o.now();
    if (snapshot.epoch !== this.epoch) {
      if (this.epoch >= 0) {
        return;
      }
      this.epoch = snapshot.epoch;
      this.clockSet = false;
      this.received = 0;
      this.latest = -1;
      this.queue.length = 0;
    }
    this.latestAt = nowMs;
    for (const echoe of snapshot.echoes) {
      if (echoe.index !== this.index) {
        continue;
      }
      const value4 = (nowMs - echoe.stamp & 65535) - echoe.hold;
      if (value4 < 5e3) {
        this.clock.roundTrip(nowMs, Math.max(0, value4));
      }
      this.received = Math.max(this.received, echoe.last);
      if (this.clockSet && !snapshot.held && echoe.margin !== noTimingSample) {
        this.clock.arrived(nowMs, echoe.at, echoe.margin);
      }
    }
    for (const event of snapshot.events) {
      const value5 = this.log.confirm(event.hash, event.e);
      if (!value5 || this.log.settled) {
        this.sworn.push(event.e);
      }
      if (this.sworn.length > 200) {
        this.sworn.shift();
      }
      if (!value5) {
        this.log.add(event.hash, event.e, true);
        this.reported.push(event.e);
        if (this.reported.length > 200) {
          this.reported.shift();
        }
      }
    }
    this.held = snapshot.held;
    if (snapshot.held) {
      this.clockSet = false;
      this.latest = snapshot.tick;
      this.queue.length = 0;
      this.queue.push(snapshot);
      return;
    }
    if (!this.clockSet) {
      this.clockSet = true;
      this.clock.restart(nowMs, snapshot.tick);
      this.sampled = Math.min(this.sampled, Math.floor(this.clock.time));
      this.queue.length = 0;
    } else if (this.clock.snapshot(nowMs, snapshot.tick), snapshot.tick <= this.latest) {
      return;
    }
    this.latest = snapshot.tick;
    this.queue.push(snapshot);
    if (this.queue.length > maxQueuedSnapshots) {
      this.queue.shift();
    }
  }
  advance(deltaSeconds, sampleInput) {
    const nowMs = this.o.now();
    this.out.length = 0;
    this.fade(deltaSeconds);
    if (this.held || !this.clockSet) {
      this.wait(nowMs);
    } else {
      this.play(deltaSeconds, nowMs, sampleInput);
    }
    this.dress();
    return this.out;
  }
  wait(nowMs) {
    const snapshot = this.queue.pop();
    this.queue.length = 0;
    if (snapshot && this.adopt(snapshot)) {
      if (Math.abs(snapshot.tick - this.tick) > correctionTickLimit) {
        this.cut();
      } else {
        this.absorb(this.cur, this.base);
      }
      copyState(this.base, this.cur);
      copyState(this.base, this.prev);
      this.tick = snapshot.tick;
      this.beginRun();
    }
    this.tell(this.tick);
    this.report(nowMs);
    interpolateState(this.prev, this.cur, 1, this.view);
  }
  play(deltaSeconds, nowMs, sampleInput) {
    const finishedAndSilent = this.finished && this.silence > 400;
    if (finishedAndSilent) {
      this.clock.time = Math.min(this.clock.time, this.tick) + Math.min(deltaSeconds, .1) * ticksPerSecond;
    } else {
      this.clock.advance(deltaSeconds, nowMs);
    }
    const wholeClockTick = Math.floor(this.clock.time);
    const tickLimit = finishedAndSilent ? 1 / 0 : this.frozen ? this.tick : this.latest + maxPredictionLead;
    const targetTick = Math.min(wholeClockTick + 1, tickLimit);
    let latestEligibleSnapshot = null;
    for (; this.queue.length && this.queue[0].tick < targetTick;) {
      latestEligibleSnapshot = this.queue.shift();
    }
    if (latestEligibleSnapshot && this.adopt(latestEligibleSnapshot)) {
      this.replay(targetTick);
    } else {
      if (this.tick > targetTick && this.baseTick < targetTick) {
        this.replay(targetTick);
      }
    }
    this.run(targetTick, sampleInput);
    this.tell(targetTick);
    if (!finishedAndSilent) {
      if (this.wire.length && this.sampled > this.received && (this.sampled !== this.sent || nowMs >= this.nextReport)) {
        this.sendInput(nowMs);
      } else {
        this.report(nowMs);
      }
    }
    this.probe.lead = this.tick - this.latest;
    interpolateState(this.prev, this.cur, this.tick > wholeClockTick ? this.clock.time - wholeClockTick : 1, this.view);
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
    this.wire.forEach((item26, index16) => {
      if (snapshot.tick - this.touched[index16] <= driverGraceTicks) {
        this.base.slots[item26].live = 1;
      }
    });
    this.base.slots.forEach((command, index16) => {
      const values2 = snapshot.ahead.find(item26 => item26.slot === index16)?.frames ?? [];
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
    const priorPrediction = this.cur;
    const baseTickDelta = this.baseTick - this.tick;
    if (baseTickDelta > 0 && baseTickDelta <= correctionTickLimit) {
      for (let index16 = this.tick + 1; index16 <= this.baseTick; index16++) {
        this.step(priorPrediction, index16, null);
      }
    }
    const replayThroughTick = Math.max(this.baseTick, Math.min(this.tick, targetTick));
    const correctedState = this.spare;
    copyState(this.base, correctedState);
    this.beginRun();
    this.fresh.length = 0;
    for (let index17 = this.baseTick + 1; index17 <= replayThroughTick; index17++) {
      if (index17 === replayThroughTick) {
        copyState(correctedState, this.prev);
      }
      this.step(correctedState, index17, this.fresh);
    }
    if (baseTickDelta > correctionTickLimit) {
      this.cut();
    } else {
      this.absorb(priorPrediction, correctedState);
    }
    this.spare = priorPrediction;
    this.cur = correctedState;
    this.tick = replayThroughTick;
    this.show(this.fresh);
  }
  run(targetTick, sampleInput) {
    this.fresh.length = 0;
    const staleSampleThresholdTicks = this.batch * 2 + 3;
    this.batch += (Math.min(Math.max(0, targetTick - this.tick), ticksPerSecond / 2) - this.batch) * .15;
    for (let tick = this.tick + 1; tick <= targetTick; tick++) {
      if (tick > this.sampled) {
        this.record(tick, targetTick - tick, staleSampleThresholdTicks, sampleInput);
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
    const framesByWireIndex = this.history[tick % inputHistoryCapacity];
    this.wire.forEach((item26, index16) => {
      const command = Object.assign(framesByWireIndex[index16], normalizeCommand(sampleInput(item26, ageTicks * tickSeconds * 1e3)));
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
    const localFrames = this.historyTick[tick % inputHistoryCapacity] === tick ? this.history[tick % inputHistoryCapacity] : null;
    this.wire.forEach((item26, index17) => {
      const command = this.inputs[item26] = localFrames ? localFrames[index17] : neutralCommand;
      if (command.mx || command.mz || command.buttons) {
        state.slots[item26].live = 1;
      }
    });
    advanceTick(state, this.cfg, this.inputs, events);
  }
  sendInput(nowMs) {
    const requestedTickCount = clamp(this.sampled - this.received, minResendTicks, maxInputTicks - 2);
    const frames = [];
    let firstTick = this.sampled;
    for (; firstTick > this.sampled - requestedTickCount + 1 && this.historyTick[(firstTick - 1) % inputHistoryCapacity] === firstTick - 1;) {
      firstTick--;
    }
    for (let index16 = firstTick; index16 <= this.sampled; index16++) {
      frames.push(...this.history[index16 % inputHistoryCapacity]);
    }
    this.nextReport = nowMs + reportEveryMs;
    this.sent = this.sampled;
    this.o.send(encodeInputPacket({
      match: this.start.no,
      epoch: this.epoch,
      stamp: nowMs,
      ack: Math.max(0, this.latest),
      newest: this.sampled,
      players: this.wire.length,
      frames
    }));
  }
  report(nowMs) {
    if (!(nowMs < this.nextReport || this.epoch < 0)) {
      this.nextReport = nowMs + reportEveryMs;
      this.o.send(encodeInputPacket({
        match: this.start.no,
        epoch: this.epoch,
        stamp: nowMs,
        ack: Math.max(0, this.latest),
        newest: 0,
        players: this.wire.length,
        frames: []
      }));
    }
  }
  tell(tick) {
    let pendingCount = 0;
    for (const item26 of this.reported) {
      if (item26.tick > tick) {
        this.reported[pendingCount++] = item26;
      } else {
        if (tick - item26.tick <= staleEventTicks) {
          this.out.push(item26);
        }
      }
    }
    this.reported.length = pendingCount;
  }
  show(events) {
    if (!events.length) {
      return;
    }
    const eventHashes = events.map(item26 => hashEventKey(item26.key));
    events.forEach((item26, index16) => this.log.claim(eventHashes[index16], item26));
    events.forEach((event, index16) => {
      if (this.log.known(eventHashes[index16], event)) {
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
      this.log.add(eventHashes[index16], event, false);
      this.out.push(event);
    });
  }
  sure(event) {
    const authoritativeBall = this.base.ball;
    if (event.type === "score" && authoritativeBall.mode === ballModes.Shot && authoritativeBall.willScore) {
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
    const priorBall = predicted.ball;
    const correctedBall = corrected.ball;
    const ballCorrection = this.ballSlack;
    probe.ballError = Math.hypot(priorBall.x - correctedBall.x, priorBall.y - correctedBall.y, priorBall.z - correctedBall.z);
    ballCorrection.x += priorBall.x - correctedBall.x;
    ballCorrection.y += priorBall.y - correctedBall.y;
    ballCorrection.z += priorBall.z - correctedBall.z;
    if (Math.hypot(ballCorrection.x, ballCorrection.y, ballCorrection.z) > ballCorrectionLimit) {
      ballCorrection.x = ballCorrection.y = ballCorrection.z = 0;
    }
  }
  cut() {
    for (const item26 of this.slack) {
      Object.assign(item26, newCorrection());
    }
    this.ballSlack.x = this.ballSlack.y = this.ballSlack.z = 0;
  }
  fade(deltaSeconds) {
    const positionDecay = Math.exp(-deltaSeconds / correctionSeconds);
    const yawDecay = Math.exp(-deltaSeconds / ballCorrectionSeconds);
    const animationDecay = Math.exp(-deltaSeconds / actionCorrectionSeconds);
    for (const item26 of this.slack) {
      item26.x *= positionDecay;
      item26.y *= positionDecay;
      item26.z *= positionDecay;
      item26.yaw *= yawDecay;
      item26.dribble *= animationDecay;
      item26.late *= animationDecay;
    }
    this.ballSlack.x *= positionDecay;
    this.ballSlack.y *= positionDecay;
    this.ballSlack.z *= positionDecay;
  }
  dress() {
    const view = this.view;
    for (let index16 = 0; index16 < view.athletes.length; index16++) {
      const athlete = view.athletes[index16];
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
    view.ball.x += this.ballSlack.x;
    view.ball.y = Math.max(0, view.ball.y + this.ballSlack.y);
    view.ball.z += this.ballSlack.z;
    const authoritativeState = this.base;
    if (this.secret.score) {
      view.score[0] = authoritativeState.score[0];
      view.score[1] = authoritativeState.score[1];
      view.run[0] = authoritativeState.run[0];
      view.run[1] = authoritativeState.run[1];
      view.scorer = authoritativeState.scorer;
      view.assister = authoritativeState.assister;
      view.lastPoints = authoritativeState.lastPoints;
    }
    if (this.secret.lights) {
      view.lightsTeam = authoritativeState.lightsTeam;
      view.lightsT = authoritativeState.lightsT;
      view.powTeam = authoritativeState.powTeam;
      view.powKind = authoritativeState.powKind;
      view.powT = authoritativeState.powT;
    }
    if (this.secret.score && view.phase === matchPhases.Scored || (this.secret.over || this.secret.score) && view.phase === matchPhases.GameOver) {
      view.phase = authoritativeState.phase;
      view.phaseT = authoritativeState.phaseT;
      view.winner = authoritativeState.winner;
    }
  }
}

export { ClientSession }
