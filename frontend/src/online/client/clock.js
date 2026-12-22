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
// Keep the configured minimum or maximum for samples arriving within 8 ms of a bucket's start and cache sorted values for percentile queries over the two-second window.
class TimingWindow {
  constructor(selectBest) {
    this.best = selectBest;
  }
  at = [];
  v = [];
  sorted = null;
  add(nowMs, value4) {
    const lastIndex = this.v.length - 1;
    if (lastIndex >= 0 && nowMs - this.at[lastIndex] < timingBucketMs) {
      this.v[lastIndex] = this.best(this.v[lastIndex], value4);
      this.sorted = null;
      return;
    }
    this.at.push(nowMs);
    this.v.push(value4);
    let expiredCount = 0;
    for (; this.at[expiredCount] < nowMs - timingWindowMs;) {
      expiredCount++;
    }
    if (expiredCount) {
      this.at.splice(0, expiredCount);
      this.v.splice(0, expiredCount);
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
    const sortedOffsets = this.sorted;
    return sortedOffsets[Math.min(sortedOffsets.length - 1, Math.max(0, Math.round((sortedOffsets.length - 1) * percentile)))];
  }
}
// Estimate fractional ticks from snapshot timing, round trips and echoed input margins, using the 10th percentile of arrival offsets for spectators and the 90th for the initial player estimate.
class ClientClock {
  constructor(initialRttMs, watching) {
    this.watching = watching;
    this.rtt = initialRttMs;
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
    const tripWindow = this.trip;
    if (nowMs - tripWindow.at < timingBucketMs) {
      if (rttMs >= tripWindow.ms) {
        return;
      }
      this.rtt = tripWindow.rtt;
      this.jitter = tripWindow.jitter;
    } else {
      tripWindow.at = nowMs;
      tripWindow.rtt = this.rtt;
      tripWindow.jitter = this.jitter;
    }
    tripWindow.ms = rttMs;
    if (this.jitter < 0) {
      this.rtt = rttMs;
      this.jitter = rttMs * .1;
      return;
    }
    const clampedDeltaMs = clamp(rttMs - this.rtt, -maxRttDeltaMs, maxRttDeltaMs);
    this.jitter += (Math.abs(clampedDeltaMs) - this.jitter) * .08;
    this.rtt += clampedDeltaMs * .08;
  }
  arrived(nowMs, tick, margin) {
    const sentOffsetTicks = this.sentOffset[tick % sentOffsetCapacity];
    if (!Number.isNaN(sentOffsetTicks)) {
      this.needed.add(nowMs, sentOffsetTicks + 1 - margin);
    }
  }
  goal(nowMs) {
    const wallTicks = nowMs * ticksPerMs;
    if (this.watching) {
      return wallTicks + this.arrivals.percentile(.1) + 1;
    }
    const arrivalOffsetTicks = this.arrivals.percentile(.9) + this.rtt * ticksPerMs + 1.5 + leadPaddingTicks;
    if (this.needed.size < minLeadSamples) {
      return wallTicks + arrivalOffsetTicks;
    }
    const requiredOffsetTicks = this.needed.percentile(.95) + leadPaddingTicks;
    if (Math.abs(requiredOffsetTicks - arrivalOffsetTicks) < 20) {
      return wallTicks + requiredOffsetTicks;
    }
    this.needed.clear();
    return wallTicks + arrivalOffsetTicks;
  }
  advance(deltaSeconds, nowMs) {
    const wallElapsedMs = nowMs - this.at;
    this.at = nowMs;
    const elapsedTicks = deltaSeconds > longFrameSeconds || wallElapsedMs > deltaSeconds * 1e3 + frameDriftMs ? wallElapsedMs * ticksPerMs : deltaSeconds * ticksPerSecond;
    const goalTick = this.goal(nowMs);
    const driftTicks = goalTick - (this.time + elapsedTicks);
    const warmingUp = nowMs - this.startedAt < clockWarmupMs;
    if (driftTicks > (warmingUp ? 2 : clockJumpTicks) || driftTicks < (warmingUp ? -4 : -30)) {
      this.time = goalTick;
    } else {
      this.time += elapsedTicks * (1 + clamp(driftTicks * clockGain, -maxClockRateChange, maxClockRateChange));
    }
    this.offset = this.time - nowMs * ticksPerMs;
  }
}

export { ClientClock }
