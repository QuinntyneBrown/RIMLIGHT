// Estimation, event confirmation, interpolation and prediction. See issues 118, 038.

import { ticksPerSecond } from '../../catalog/rules.js'
import { clamp } from '../../match/math.js'

const ticksPerMs = ticksPerSecond / 1e3;
const maxClockRateChange = .03;
const clockGain = .02;
const clockJumpTicks = 6;
const clockWarmupMs = 1500;
const longFrameSeconds = .06;
const frameDriftMs = 20;
const leadPaddingTicks = .35;
const timingWindowMs = 2e3;
const minLeadSamples = 8;
const timingBucketMs = 8;
const maxRttDeltaMs = 60;
const sentOffsetCapacity = 256;
class TimingWindow {
  constructor(best) {
    this.best = best;
  }
  at = [];
  v = [];
  sorted = null;
  add(nowMs, value4) {
    const value5 = this.v.length - 1;
    if (value5 >= 0 && nowMs - this.at[value5] < timingBucketMs) {
      this.v[value5] = this.best(this.v[value5], value4);
      this.sorted = null;
      return;
    }
    this.at.push(nowMs);
    this.v.push(value4);
    let result2 = 0;
    for (; this.at[result2] < nowMs - timingWindowMs;) {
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
  percentile(percentile) {
    this.sorted ??= [...this.v].sort((left, right) => left - right);
    const values2 = this.sorted;
    return values2[Math.min(values2.length - 1, Math.max(0, Math.round((values2.length - 1) * percentile)))];
  }
}
class ClientClock {
  constructor(rtt, watching) {
    this.watching = watching;
    this.rtt = rtt;
  }
  time = 0;
  rtt;
  jitter = -1;
  needed = new TimingWindow(Math.min);
  arrivals = new TimingWindow(Math.max);
  sentOffset = new Float64Array(sentOffsetCapacity);
  offset = 0;
  startedAt = 0;
  at = 0;
  trip = {
    at: -1 / 0,
    ms: 0,
    rtt: 0,
    jitter: 0
  };
  restart(nowMs, tick) {
    this.needed.clear();
    this.arrivals.clear();
    this.arrivals.add(nowMs, tick - nowMs * ticksPerMs);
    this.startedAt = this.at = nowMs;
    this.time = this.goal(nowMs);
    this.offset = this.time - nowMs * ticksPerMs;
  }
  sent(tick, held) {
    this.sentOffset[tick % sentOffsetCapacity] = held ? NaN : this.offset;
  }
  snapshot(nowMs, tick) {
    this.arrivals.add(nowMs, tick - nowMs * ticksPerMs);
  }
  roundTrip(nowMs, rttMs) {
    const trip = this.trip;
    if (nowMs - trip.at < timingBucketMs) {
      if (rttMs >= trip.ms) {
        return;
      }
      this.rtt = trip.rtt;
      this.jitter = trip.jitter;
    } else {
      trip.at = nowMs;
      trip.rtt = this.rtt;
      trip.jitter = this.jitter;
    }
    trip.ms = rttMs;
    if (this.jitter < 0) {
      this.rtt = rttMs;
      this.jitter = rttMs * .1;
      return;
    }
    const value4 = clamp(rttMs - this.rtt, -maxRttDeltaMs, maxRttDeltaMs);
    this.jitter += (Math.abs(value4) - this.jitter) * .08;
    this.rtt += value4 * .08;
  }
  arrived(nowMs, tick, margin) {
    const value4 = this.sentOffset[tick % sentOffsetCapacity];
    if (!Number.isNaN(value4)) {
      this.needed.add(nowMs, value4 + 1 - margin);
    }
  }
  goal(nowMs) {
    const value4 = nowMs * ticksPerMs;
    if (this.watching) {
      return value4 + this.arrivals.percentile(.1) + 1;
    }
    const value5 = this.arrivals.percentile(.9) + this.rtt * ticksPerMs + 1.5 + leadPaddingTicks;
    if (this.needed.size < minLeadSamples) {
      return value4 + value5;
    }
    const value6 = this.needed.percentile(.95) + leadPaddingTicks;
    if (Math.abs(value6 - value5) < 20) {
      return value4 + value6;
    }
    this.needed.clear();
    return value4 + value5;
  }
  advance(deltaSeconds, nowMs) {
    const value4 = nowMs - this.at;
    this.at = nowMs;
    const value5 = deltaSeconds > longFrameSeconds || value4 > deltaSeconds * 1e3 + frameDriftMs ? value4 * ticksPerMs : deltaSeconds * ticksPerSecond;
    const time = this.goal(nowMs);
    const value6 = time - (this.time + value5);
    const matches = nowMs - this.startedAt < clockWarmupMs;
    if (value6 > (matches ? 2 : clockJumpTicks) || value6 < (matches ? -4 : -30)) {
      this.time = time;
    } else {
      this.time += value5 * (1 + clamp(value6 * clockGain, -maxClockRateChange, maxClockRateChange));
    }
    this.offset = this.time - nowMs * ticksPerMs;
  }
}

export { ClientClock }
