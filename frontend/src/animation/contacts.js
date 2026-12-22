// Contact events, phase and footwork. See issues 066.

import { computeStancePitch, estimateStanceProgress, estimateStoppingDistance, extraStopStep, facingWeight, heelCurve, kickEnvelope, kickPitch, kickTip, kneeCurve, newFootState, noStopStep, replantDistance, replantSeconds, stopStepPatterns } from './steps.js'
import { decaySpring, footChannels, footForward, footHeight, footOffset, footPitch, footSideways, footYaw, motionClamp, motionLerp, motionSmoothstep, motionUnit, rootVelocity, signedAngle, toRadians } from '../motion/decoder.js'
import { extendedLegRatio, foldedLegRatio, footClearance, footLiftAcceleration, footPitchAcceleration, horizontalStepGain, maxFootPitchRate, maxLiftRate, maxStepSpeed, minSwingSpeed, paceScale, reachRate, swingDeceleration, toePace, touchdownRate, verticalStepGain } from './foot-limits.js'

// Track world-space feet across stand, gait, halt, script, tape and air modes, reporting pre-contact downward speed only on new landings and suppressing strikes after reset or when dt < 0.0001 seconds.
class FootPlacementController {
  f = [newFootState(), newFootState()];
  phase = 0;
  mode = "stand";
  began = false;
  first = 0;
  done = false;
  caught = -1;
  asks = 0;
  strays = new Float64Array(4);
  count = 0;
  next = 0;
  hx = 0;
  hz = 1;
  hv = 0;
  last = [noStopStep, noStopStep];
  waits = 0;
  outer = -1;
  spent = false;
  beat = 1;
  fresh = true;
  steps = null;
  at = 0;
  rest = [new Float64Array(10), new Float64Array(10)];
  lured = new Float64Array(4);
  leapt = [true, true];
  flew = false;
  skim = new Float64Array(2);
  glide = new Float64Array(4);
  glideV = new Float64Array(4);
  goes = new Float64Array(4);
  age = new Float64Array(2);
  due = new Float64Array(2).fill(.2);
  mend = new Float64Array(2);
  struck = new Float64Array(2).fill(-1);
  swept = new Float64Array(2);
  reset() {
    this.fresh = true;
    this.phase = 0;
    this.asks = 0;
    this.waits = 0;
    this.outer = -1;
    this.spent = false;
    this.caught = -1;
    this.count = 0;
    this.done = false;
    this.mode = "stand";
  }
  lift(footIndex, duration, height) {
    const foot = this.f[footIndex];
    const velocityWeight = foot.down ? 0 : 1;
    foot.ex = foot.wx * velocityWeight;
    foot.ey = Math.max(foot.wy, -foot.lift / duration) * velocityWeight;
    foot.ez = foot.wz * velocityWeight;
    foot.down = false;
    foot.u = 0;
    foot.dur = duration;
    foot.h = height;
    foot.from = 0;
    foot.pace = 0;
    foot.late = false;
    foot.job = -1;
    foot.tug = false;
    foot.pivot = false;
    foot.gx = foot.gz = 0;
    foot.sx = foot.x;
    foot.sz = foot.z;
    foot.syaw = foot.yaw;
    foot.spitch = foot.pitch;
    foot.slift = foot.lift;
    foot.turn = 0;
  }
  head(foot, targetYaw, weight) {
    foot.turn += signedAngle(targetYaw - foot.syaw - foot.turn);
    foot.yaw = foot.syaw + foot.turn * weight;
  }
  chase(footIndex, input, targetX, targetZ, resetTracking) {
    const foot = this.f[footIndex];
    const deltaSeconds = input.dt;
    const base = footIndex * 2;
    const previousTargets = this.lured;
    const reachOffsets = this.pulled;
    if (deltaSeconds < 1e-4) {
      return true;
    }
    if (resetTracking) {
      reachOffsets[base] = reachOffsets[base + 1] = 0;
    } else {
      const value4 = Math.exp(-8 * deltaSeconds);
      reachOffsets[base] *= value4;
      reachOffsets[base + 1] *= value4;
      targetX += reachOffsets[base];
      targetZ += reachOffsets[base + 1];
    }
    const speedLimit = Math.min(Math.max(minSwingSpeed, 1.5 * input.speed), horizontalStepGain * (.95 * input.leg - foot.lift));
    const velocityScale = Math.min(1, 1.4 * speedLimit / Math.max(.001, Math.hypot(foot.wx - input.vx, foot.wz - input.vz)));
    const initialVx = input.vx + (foot.wx - input.vx) * velocityScale;
    const initialVz = input.vz + (foot.wz - input.vz) * velocityScale;
    const targetVx = resetTracking ? initialVx : (targetX - previousTargets[base]) / deltaSeconds;
    const targetVz = resetTracking ? initialVz : (targetZ - previousTargets[base + 1]) / deltaSeconds;
    const errorX = targetX - targetVx * deltaSeconds - foot.x;
    const errorZ = targetZ - targetVz * deltaSeconds - foot.z;
    const distance = Math.hypot(errorX, errorZ);
    const correctionRate = distance > 1e-6 ? Math.min(1 / deltaSeconds, Math.sqrt(2 * swingDeceleration / distance)) : 0;
    let nextVx = targetVx + errorX * correctionRate;
    let nextVz = targetVz + errorZ * correctionRate;
    const relativeVx = nextVx - input.vx;
    const relativeVz = nextVz - input.vz;
    const relativeSpeed = Math.hypot(relativeVx, relativeVz);
    if (relativeSpeed > speedLimit) {
      nextVx = input.vx + relativeVx * speedLimit / relativeSpeed;
      nextVz = input.vz + relativeVz * speedLimit / relativeSpeed;
    }
    {
      const cosine = Math.cos(foot.pitch);
      const sine = Math.sin(Math.abs(foot.pitch));
      const value5 = foot.pitch > 0 ? input.toe * (1 - cosine) : 0;
      const value6 = foot.x + Math.sin(foot.yaw) * value5 - input.jx[footIndex];
      const value7 = foot.z + Math.cos(foot.yaw) * value5 - input.jz[footIndex];
      const value8 = input.jy[footIndex] - foot.lift - .09 * input.leg * cosine - input.toe * sine;
      const magnitude = Math.sqrt(Math.max(.01, (motionLerp(foldedLegRatio, extendedLegRatio, motionSmoothstep(.1, .5, foot.u)) * input.leg) ** 2 - value8 * value8));
      const value9 = Math.hypot(value6, value7) || 1e-6;
      const value10 = magnitude - value9;
      const ratio = ((nextVx - input.vx) * value6 + (nextVz - input.vz) * value7) / value9;
      const value11 = value10 > 0 ? Math.sqrt(2 * footLiftAcceleration * value10) : value10 * 22;
      if (ratio > value11) {
        const ratio2 = Math.min(ratio - value11, swingDeceleration * deltaSeconds) / value9;
        nextVx -= ratio2 * value6;
        nextVz -= ratio2 * value7;
        reachOffsets[base] -= ratio2 * value6 * deltaSeconds;
        reachOffsets[base + 1] -= ratio2 * value7 * deltaSeconds;
        targetX -= ratio2 * value6 * deltaSeconds;
        targetZ -= ratio2 * value7 * deltaSeconds;
      }
    }
    const deltaVx = nextVx - initialVx;
    const deltaVz = nextVz - initialVz;
    const velocityChange = Math.hypot(deltaVx, deltaVz);
    const maxChange = swingDeceleration * deltaSeconds;
    if (velocityChange > maxChange) {
      nextVx = initialVx + deltaVx * maxChange / velocityChange;
      nextVz = initialVz + deltaVz * maxChange / velocityChange;
    }
    foot.x += nextVx * deltaSeconds;
    foot.z += nextVz * deltaSeconds;
    previousTargets[base] = targetX;
    previousTargets[base + 1] = targetZ;
    return Math.hypot(foot.x - targetX, foot.z - targetZ) < .012;
  }
  carry(foot, input, targetX, targetZ) {
    const carriedX = foot.x + input.vx * input.dt;
    const carriedZ = foot.z + input.vz * input.dt;
    const errorX = targetX - carriedX;
    const errorZ = targetZ - carriedZ;
    const speedLimit = Math.min(maxStepSpeed, verticalStepGain * (.95 * input.leg - foot.lift));
    const correctionWeight = Math.min(1, speedLimit * input.dt / Math.max(1e-6, Math.hypot(errorX, errorZ)));
    foot.x = carriedX + errorX * correctionWeight;
    foot.z = carriedZ + errorZ * correctionWeight;
  }
  pitch(foot, targetPitch, deltaSeconds) {
    if (deltaSeconds < 1e-4) {
      return;
    }
    const targetRate = motionClamp((targetPitch - foot.pitch) / deltaSeconds, -maxFootPitchRate, maxFootPitchRate);
    const maxRateChange = footPitchAcceleration * deltaSeconds;
    foot.pitch += (foot.tip === foot.tip ? motionClamp(targetRate, foot.tip - maxRateChange, foot.tip + maxRateChange) : targetRate) * deltaSeconds;
  }
  aims = new Float64Array(2);
  anew = [true, true];
  tips(footIndex, targetPitch, deltaSeconds, resetRate) {
    const foot = this.f[footIndex];
    if (deltaSeconds < 1e-4) {
      return;
    }
    const accelerationLimit = 620;
    const targetRate = resetRate ? 0 : motionClamp((targetPitch - this.aims[footIndex]) / deltaSeconds, -maxFootPitchRate, maxFootPitchRate);
    const pitchError = targetPitch - foot.pitch;
    const brakingRate = Math.sqrt(2 * accelerationLimit * Math.abs(pitchError - targetRate * deltaSeconds));
    const previousRate = foot.tip === foot.tip ? foot.tip : targetRate;
    const rate = motionClamp(motionClamp(pitchError / deltaSeconds, targetRate - brakingRate, targetRate + brakingRate), previousRate - accelerationLimit * deltaSeconds, previousRate + accelerationLimit * deltaSeconds);
    foot.pitch += motionClamp(rate, -maxFootPitchRate, maxFootPitchRate) * deltaSeconds;
    this.aims[footIndex] = targetPitch;
  }
  plant(footIndex) {
    const foot = this.f[footIndex];
    if (foot.hang > .02) {
      foot.pitch = foot.shown;
    }
    if (!foot.down && !this.fresh) {
      this.settles(footIndex, false);
    }
    foot.down = true;
    foot.u = 1;
    foot.lift = 0;
    foot.since = 0;
    foot.late = false;
    foot.job = -1;
    foot.pivot = false;
  }
  update(mode, input, steps, clipSeconds, mirror, rigScale) {
    const {
      struck: strikeSpeeds,
      swept: sweepSpeeds
    } = this;
    const suppressStrikes = this.fresh || input.dt < 1e-4;
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = this.f[index16];
      strikeSpeeds[index16] = suppressStrikes || value4.down ? -1 : Math.max(0, -value4.wy);
      sweepSpeeds[index16] = Math.hypot(value4.wx, value4.wz);
    }
    this.put(mode, input, steps, clipSeconds, mirror, rigScale);
    for (let index17 = 0; index17 < 2; index17++) {
      if (!this.f[index17].down) {
        strikeSpeeds[index17] = -1;
      }
    }
  }
  put(mode, input, steps, clipSeconds, mirror, rigScale) {
    const sinYaw = Math.sin(input.yaw);
    const cosYaw = Math.cos(input.yaw);
    this.began = false;
    if (this.fresh) {
      this.fresh = false;
      for (let index16 = 0; index16 < 2; index16++) {
        const point = this.f[index16];
        point.x = input.x + input.nx[index16] * cosYaw + input.nz[index16] * sinYaw;
        point.z = input.z - input.nx[index16] * sinYaw + input.nz[index16] * cosYaw;
        point.yaw = input.yaw + input.nyaw[index16];
        point.pitch = input.nheel[index16];
        point.lift = 0;
        point.down = true;
        point.u = 1;
        point.since = 1;
        point.fold = point.tip = point.was = NaN;
        point.wx = point.wy = point.wz = 0;
        point.px = point.x;
        point.py = 0;
        point.pz = point.z;
      }
      this.phase = 0;
      this.beat = input.cadence;
      if (mode === "gait") {
        const {
          x: input2,
          z: input3,
          dt
        } = input;
        input.dt = 1 / (24 * input.cadence);
        for (let index17 = 0, index18 = 0; index17 < 96 && !(index17 > 48 && this.phase < index18); index17++) {
          index18 = this.phase;
          input.x += input.vx * input.dt;
          input.z += input.vz * input.dt;
          this.gait(input, false, sinYaw, cosYaw);
        }
        const value4 = input2 - input.x;
        const value5 = input3 - input.z;
        for (const item28 of this.f) {
          item28.x += value4;
          item28.sx += value4;
          item28.gx += value4;
          item28.px = item28.x;
          item28.z += value5;
          item28.sz += value5;
          item28.gz += value5;
          item28.pz = item28.z;
          item28.py = item28.lift;
        }
        input.x = input2;
        input.z = input3;
        input.dt = dt;
        this.mode = mode;
      } else if (mode === "tape") {
        this.play(input, input.tape, true, true);
      } else if (mode === "script" && steps) {
        for (const step of steps) {
          if (clipSeconds >= step.t1) {
            const point2 = this.f[step.f === "L" !== mirror ? 0 : 1];
            const value6 = mirror ? -1 : 1;
            const value7 = step.x * rigScale * value6;
            const value8 = step.z * rigScale;
            point2.x = input.x + value7 * cosYaw + value8 * sinYaw;
            point2.z = input.z - value7 * sinYaw + value8 * cosYaw;
            point2.yaw = input.yaw + step.yaw * value6 * (Math.PI / 180);
          }
        }
      }
    }
    if (this.mode === "air") {
      for (const item29 of this.f) {
        this.clock(item29, input.dt);
      }
    }
    if (mode === "air") {
      this.mode = mode;
      this.asks = 0;
      for (const item30 of this.f) {
        item30.tip = (item30.pitch - item30.was) / Math.max(input.dt, .001);
        item30.was = item30.pitch;
        item30.down = false;
        item30.u = 1;
        item30.since = 0;
        item30.job = -1;
      }
      return;
    }
    const previousMode = this.mode;
    this.flew = previousMode === "air";
    if (mode === "tape") {
      this.mode = mode;
      this.asks = 0;
      this.caught = -1;
      this.steps = steps;
      this.at = clipSeconds;
      for (const item31 of this.f) {
        item31.since += input.dt;
        item31.tip = (item31.pitch - item31.was) / Math.max(input.dt, .001);
        item31.was = item31.pitch;
      }
      this.play(input, input.tape, previousMode !== "tape", false);
      for (const item32 of this.f) {
        this.clock(item32, input.dt);
      }
      return;
    }
    const scriptRestarted = mode === "script" && (steps !== this.steps || clipSeconds < this.at - .05);
    this.steps = steps;
    this.at = clipSeconds;
    if (previousMode === "air") {
      for (let index19 = 0; index19 < 2; index19++) {
        if (mode === "script" && steps?.some(value10 => (value10.f === "L" !== mirror ? 0 : 1) === index19 && clipSeconds >= value10.t0 && clipSeconds < value10.t1)) {
          continue;
        }
        const value9 = this.f[index19];
        if (value9.lift > .07 && this.f[1 - index19].lift < value9.lift - .04) {
          this.lift(index19, motionClamp(value9.lift * .6, .08, .16), 0);
          continue;
        }
        value9.pitch = motionClamp(value9.pitch, 0, .5);
        this.plant(index19);
      }
    } else if ((previousMode !== mode || scriptRestarted) && mode !== "halt") {
      for (let index20 = 0; index20 < 2; index20++) {
        if (!this.f[index20].down) {
          this.lift(index20, motionClamp((1 - this.f[index20].u) * this.f[index20].dur, .07, .16), .02);
        }
      }
    }
    this.mode = mode;
    if (mode !== "stand") {
      this.asks = 0;
    }
    for (const item33 of this.f) {
      item33.since += input.dt;
      item33.tip = (item33.pitch - item33.was) / Math.max(input.dt, .001);
      item33.was = item33.pitch;
    }
    if (mode === "gait") {
      this.caught = -1;
    } else {
      if (this.caught >= 0) {
        this.caught += input.dt;
      }
    }
    if (mode === "gait") {
      this.gait(input, previousMode !== "gait", sinYaw, cosYaw);
    } else {
      if (mode === "halt") {
        this.halt(input, previousMode !== "halt", sinYaw, cosYaw);
      } else {
        if (mode === "script" && steps) {
          this.script(input, steps, clipSeconds, mirror, rigScale, sinYaw, cosYaw);
        } else {
          if (previousMode !== "stand") {
            this.strays.fill(0);
          }
          this.stand(input, sinYaw, cosYaw);
        }
      }
    }
    for (const item34 of this.f) {
      this.clock(item34, input.dt);
    }
  }
  clock(foot, deltaSeconds) {
    if (deltaSeconds > 1e-4) {
      const value4 = foot.down ? 0 : 1 / deltaSeconds;
      foot.wx = (foot.x - foot.px) * value4;
      foot.wy = (foot.lift - foot.py) * value4;
      foot.wz = (foot.z - foot.pz) * value4;
    }
    foot.px = foot.x;
    foot.py = foot.lift;
    foot.pz = foot.z;
  }
  strayed(input, tape, sinFacing, cosFacing) {
    const sample = tape.now;
    const sampleScale = input.scale;
    let correctionFoot = -1;
    let worstError = 1;
    for (let index16 = 0; index16 < 2; index16++) {
      const point = this.f[index16];
      const value4 = footOffset + index16 * footChannels;
      const value5 = sample[value4 + footSideways] * sampleScale;
      const value6 = sample[value4 + footForward] * sampleScale;
      if (point.since < .09 || tape.left[index16] < .16) {
        continue;
      }
      const value7 = input.x + value5 * cosFacing + value6 * sinFacing + input.offX - point.x - Math.sin(point.yaw) * input.toe;
      const value8 = input.z - value5 * sinFacing + value6 * cosFacing + input.offZ - point.z - Math.cos(point.yaw) * input.toe;
      const value9 = Math.hypot(value7, value8) / (.2 * input.hip) + Math.abs(signedAngle(input.facing + sample[value4 + footYaw] * toRadians - point.yaw)) / 1.1;
      if (value9 > worstError) {
        worstError = value9;
        correctionFoot = index16;
      }
    }
    return correctionFoot;
  }
  reach(footIndex, input, tape) {
    const sample = tape.now;
    const sampleScale = input.scale;
    const sinFacing = Math.sin(input.facing);
    const cosFacing = Math.cos(input.facing);
    const sampleSpeed = Math.hypot(sample[rootVelocity], sample[rootVelocity + 1]);
    const directionX = sampleSpeed > 14 ? sample[rootVelocity + 1] / sampleSpeed : 0;
    const directionZ = sampleSpeed > 14 ? sample[rootVelocity] / sampleSpeed : 0;
    const strideCorrection = (tape.drift[footIndex * 2] * directionX + tape.drift[footIndex * 2 + 1] * directionZ) * (tape.stride - 1);
    const driftX = (tape.drift[footIndex * 2] + strideCorrection * directionX) * sampleScale;
    const driftZ = (tape.drift[footIndex * 2 + 1] + strideCorrection * directionZ) * sampleScale;
    const lookaheadSeconds = tape.stops ? Math.min(tape.half[footIndex], .05) : tape.half[footIndex];
    this.ahead[0] = input.vx * lookaheadSeconds + driftX * cosFacing + driftZ * sinFacing + input.offX;
    this.ahead[1] = input.vz * lookaheadSeconds - driftX * sinFacing + driftZ * cosFacing + input.offZ;
    return this.ahead;
  }
  ahead = new Float64Array(2);
  pulled = new Float64Array(4);
  touch = [0, 0];
  meets = new Float64Array(12);
  tread = null;
  trail = new Float64Array(4);
  settles(footIndex, includeVertical) {
    const tread = this.tread;
    const foot = this.f[footIndex];
    const base = footIndex * 12;
    const trail = this.trail;
    foot.x += trail[footIndex * 2];
    foot.z += trail[footIndex * 2 + 1];
    trail[footIndex * 2] = trail[footIndex * 2 + 1] = 0;
    if (!!tread) {
      foot.x += tread[base + 6];
      foot.z += tread[base + 8];
      foot.wx += tread[base + 9];
      foot.wz += tread[base + 11];
      if (includeVertical) {
        foot.lift = Math.max(0, foot.lift + tread[base + 7]);
        foot.wy += tread[base + 10];
      }
      for (let index16 = 0; index16 < 6; index16++) {
        if (includeVertical || index16 % 3 !== 1) {
          tread[base + index16] += tread[base + 6 + index16];
          tread[base + 6 + index16] = 0;
        }
      }
    }
  }
  play(input, tape, entering, initialize) {
    const sample = tape.now;
    const sampleRates = tape.speed;
    const sampleScale = input.scale;
    const sinFacing = Math.sin(input.facing);
    const cosFacing = Math.cos(input.facing);
    const sampleSpeed = Math.hypot(sample[rootVelocity], sample[rootVelocity + 1]);
    const directionX = sampleSpeed > 14 ? sample[rootVelocity + 1] / sampleSpeed : 0;
    const directionZ = sampleSpeed > 14 ? sample[rootVelocity] / sampleSpeed : 0;
    const strideDelta = tape.stride - 1;
    const playbackRate = tape.rate * (1 + tape.hurry);
    this.phase = tape.phase;
    const speedWeight = motionSmoothstep(4.5, 6.5, input.speed / input.hip);
    const extraKick = tape.reel?.loop ? 0 : input.kick;
    const correctionFoot = !initialize && input.speed < .8 && !tape.acts && tape.down[0] && tape.down[1] && this.f[0].down && this.f[1].down ? this.strayed(input, tape, sinFacing, cosFacing) : -1;
    for (let index16 = 0; index16 < 2; index16++) {
      if (entering) {
        this.touch[index16] = this.flew ? 1 : 0;
      }
      const point = this.f[index16];
      const value4 = footOffset + index16 * footChannels;
      const value5 = this.rest[index16];
      const value6 = tape.down[index16] || tape.left[index16] < .1 && !tape.jumped && (this.touch[index16] > 1 || this.touch[index16] === 1 && point.lift < .02);
      const matches = correctionFoot === index16;
      let result2 = (sample[value4 + footSideways] * directionX + sample[value4 + footForward] * directionZ) * strideDelta;
      const value7 = (sample[value4 + footSideways] + result2 * directionX) * sampleScale;
      const value8 = (sample[value4 + footForward] + result2 * directionZ) * sampleScale;
      result2 = (sampleRates[value4 + footSideways] * directionX + sampleRates[value4 + footForward] * directionZ) * strideDelta;
      const value9 = (sampleRates[value4 + footSideways] + result2 * directionX) * sampleScale * playbackRate;
      const value10 = (sampleRates[value4 + footForward] + result2 * directionZ) * sampleScale * playbackRate;
      result2 = (tape.drift[index16 * 2] * directionX + tape.drift[index16 * 2 + 1] * directionZ) * strideDelta;
      const value11 = (tape.drift[index16 * 2] + result2 * directionX) * sampleScale;
      const value12 = (tape.drift[index16 * 2 + 1] + result2 * directionZ) * sampleScale;
      const value13 = value7 * cosFacing + value8 * sinFacing;
      const value14 = -value7 * sinFacing + value8 * cosFacing;
      let maxValue = Math.max(-.55, sample[value4 + footPitch] * toRadians);
      point.more = point.moreV = point.moreTip = 0;
      if (initialize) {
        const value15 = input.facing + sample[value4 + footYaw] * toRadians;
        point.down = value6;
        point.yaw = value15;
        point.pitch = maxValue;
        point.lift = value6 ? 0 : sample[value4 + footHeight] * sampleScale;
        point.x = input.x + value13 - Math.sin(value15) * input.toe;
        point.z = input.z + value14 - Math.cos(value15) * input.toe;
        point.since = 0;
        this.age[index16] = this.due[index16] = 1;
        value5.fill(0);
        point.u = value6 ? 1 : .5;
        continue;
      }
      if (point.down && value6 && !matches) {
        const value16 = (sampleRates[value4 + footYaw] + sample[rootVelocity + 2]) * toRadians * playbackRate;
        if (Math.abs(value16) > .6) {
          this.spin(point, motionClamp(value16 * input.dt, -.16, .16), point.shown < -.03 ? -.54 * input.toe : input.toe);
        }
        this.tips(index16, maxValue, input.dt, tape.jumped || this.anew[index16]);
        this.anew[index16] = false;
        point.lift = 0;
        point.u = 1;
        continue;
      }
      const value17 = tape.stops ? Math.min(tape.half[index16], .05) : tape.half[index16];
      const minValue = Math.min((value6 ? 0 : tape.left[index16]) + value17 * .5, .16);
      const value18 = this.soon(input.vx, input.ax, minValue);
      const value19 = this.soon(input.vz, input.az, minValue);
      const value20 = value7 + value11;
      const value21 = value8 + value12;
      let result3 = value18 * value17 + value20 * cosFacing + value21 * sinFacing - value13 + input.offX;
      let result4 = value19 * value17 - value20 * sinFacing + value21 * cosFacing - value14 + input.offZ;
      {
        const glide = this.glide;
        const glideV = this.glideV;
        const goes = this.goes;
        const value22 = index16 * 2;
        if (point.down || entering || tape.jumped || tape.skips[index16]) {
          glide[value22] = glide[value22 + 1] = glideV[value22] = glideV[value22 + 1] = 0;
        } else {
          const value23 = result3 - goes[value22];
          const value24 = result4 - goes[value22 + 1];
          const distance = Math.hypot(value23, value24);
          const value25 = distance - reachRate * input.dt;
          if (value25 > 0) {
            glide[value22] -= value23 * value25 / distance;
            glide[value22 + 1] -= value24 * value25 / distance;
          }
          decaySpring(glide, glideV, value22, 20, input.dt);
          decaySpring(glide, glideV, value22 + 1, 20, input.dt);
        }
        goes[value22] = result3;
        goes[value22 + 1] = result4;
        result3 += glide[value22];
        result4 += glide[value22 + 1];
      }
      const value26 = !value6 && tape.leaps < tape.left[index16];
      const value27 = value6 ? 1 : value26 ? 0 : motionSmoothstep(0, 1, tape.since[index16] / Math.max(.05, tape.since[index16] + tape.left[index16]));
      const value28 = input.facing + sample[value4 + footYaw] * toRadians;
      const value29 = input.x + value13 + result3 * value27;
      const value30 = input.z + value14 + result4 * value27;
      const maxValue2 = Math.max(.05, tape.since[index16] + tape.left[index16]);
      if (extraKick > .01 && !value6 && !value26 && !tape.acts) {
        const value31 = motionUnit(tape.since[index16] / maxValue2);
        const value32 = kickEnvelope(value31);
        point.more = kickPitch * extraKick * value32 * sampleScale;
        point.moreV = kickPitch * extraKick * (kickEnvelope(Math.min(1, value31 + .02)) - value32) * sampleScale / (.02 * maxValue2);
        point.moreTip = kickTip * extraKick * value32;
        maxValue += point.moreTip;
      }
      const value33 = sampleScale * motionLerp(input.heels, input.knees, motionSmoothstep(-14, 10, sample[value4 + footSideways] * directionX + sample[value4 + footForward] * directionZ));
      const value34 = value6 ? 0 : sample[value4 + footHeight] * value33 + point.more;
      this.age[index16] += input.dt;
      if (point.down || tape.jumped || tape.skips[index16]) {
        this.touch[index16] = 0;
      }
      if (value6 && this.touch[index16] === 1) {
        const meets = this.meets;
        const value35 = index16 * 6;
        this.touch[index16] = 2;
        this.settles(index16, true);
        meets[value35] = point.x + Math.sin(point.yaw) * input.toe;
        meets[value35 + 1] = point.z + Math.cos(point.yaw) * input.toe;
        meets[value35 + 2] = point.wx;
        meets[value35 + 3] = point.wz;
        meets[value35 + 4] = point.lift;
        meets[value35 + 5] = motionClamp(1.8 * point.lift / Math.max(1, -point.wy), .017, .05);
        value5.fill(0);
        value5[3] = signedAngle(point.yaw - value28);
        value5[4] = point.pitch - maxValue;
        this.age[index16] = 0;
        this.due[index16] = .06;
        this.mend[index16] = 0;
        this.anew[index16] = this.leapt[index16] = true;
        point.since = 0;
        point.sx = point.x;
        point.sz = point.z;
      }
      if (point.down || entering || tape.jumped || tape.skips[index16]) {
        const value36 = point.down ? 0 : 1;
        const value37 = value9 * cosFacing + value10 * sinFacing;
        const value38 = -value9 * sinFacing + value10 * cosFacing;
        const value39 = input.dt * value36;
        const value40 = point.tip === point.tip ? point.tip * value36 : 0;
        value5[0] = point.x + point.wx * value39 + Math.sin(point.yaw) * input.toe - value29;
        value5[1] = point.z + point.wz * value39 + Math.cos(point.yaw) * input.toe - value30;
        value5[2] = Math.max(0, point.lift + point.wy * value39) - value34;
        value5[3] = signedAngle(point.yaw - value28);
        value5[4] = point.pitch + value40 * value39 - maxValue;
        value5[5] = point.wx * value36 - (input.vx + value37 + input.spin * value14);
        value5[6] = point.wz * value36 - (input.vz + value38 - input.spin * value13);
        value5[7] = point.wy * value36 - (value6 ? 0 : sampleRates[value4 + footHeight] * value33 * playbackRate + point.moreV);
        value5[8] = -(sampleRates[value4 + footYaw] * toRadians * playbackRate + input.spin) * (1 - value36);
        value5[9] = motionClamp(value40 - sampleRates[value4 + footPitch] * toRadians * playbackRate, -12, 12) * value36;
        this.age[index16] = 0;
        this.anew[index16] = this.leapt[index16] = true;
        const distance2 = Math.hypot(value5[0], value5[1]);
        const value41 = input.dt > 0 && !value6 ? Math.hypot(input.x + value18 * (tape.left[index16] + value17) + value20 * cosFacing + value21 * sinFacing + input.offX - point.x - Math.sin(point.yaw) * input.toe, input.z + value19 * (tape.left[index16] + value17) - value20 * sinFacing + value21 * cosFacing + input.offZ - point.z - Math.cos(point.yaw) * input.toe) / (toePace[0] + toePace[1] * input.speed) : 0;
        this.mend[index16] = matches ? Math.min(.075, .035 + .07 * distance2) : value6 && distance2 > .12 ? Math.max(0, Math.min(.08, .16 * distance2) - point.lift * .5) : 0;
        this.due[index16] = matches ? motionClamp(.17 + .3 * distance2, .19, .34) : value6 ? motionClamp(distance2 / 4 + point.lift * .4, .05, .24) : Math.max(.17, value26 ? tape.leaps : Math.max(Math.min(value41, tape.left[index16] + .09), motionLerp(tape.left[index16], Math.min(tape.left[index16], .13), speedWeight)));
        if (point.down) {
          point.sx = point.x;
          point.sz = point.z;
          point.u = 0;
        }
        point.down = false;
        point.since = 0;
        point.tug = false;
      }
      const value42 = motionUnit(this.age[index16] / this.due[index16]);
      const value43 = 1 - motionSmoothstep(0, 1, value42);
      const value44 = this.age[index16] * (1 - value42) * (1 - value42);
      point.yaw = value28 + (value5[3] + value5[8] * value44) * value43;
      this.tips(index16, maxValue + (value5[4] + value5[9] * value44) * value43, input.dt, this.anew[index16]);
      this.anew[index16] = false;
      const value45 = value29 + (value5[0] + value5[5] * value44) * value43 - Math.sin(point.yaw) * input.toe;
      const value46 = value30 + (value5[1] + value5[6] * value44) * value43 - Math.cos(point.yaw) * input.toe;
      if (value6 && this.touch[index16] === 2) {
        const meets2 = this.meets;
        const value47 = index16 * 6;
        const value48 = motionUnit((this.age[index16] + input.dt) / meets2[value47 + 5]);
        const ratio = (1 - (1 - value48) * (1 - value48) * (1 - value48)) * meets2[value47 + 5] / 3;
        point.x = meets2[value47] + meets2[value47 + 2] * ratio - Math.sin(point.yaw) * input.toe;
        point.z = meets2[value47 + 1] + meets2[value47 + 3] * ratio - Math.cos(point.yaw) * input.toe;
        point.lift = meets2[value47 + 4] * (1 - value48) * (1 - value48);
        point.u = .95;
        point.dur = .1;
        this.leapt[index16] = true;
        if (value48 >= 1) {
          point.down = true;
          point.u = 1;
          point.lift = 0;
          point.since = 0;
          point.tug = false;
          point.pivot = false;
          this.age[index16] = this.due[index16];
          this.touch[index16] = 3;
        }
        continue;
      }
      const value49 = this.chase(index16, input, value45, value46, this.leapt[index16]);
      this.leapt[index16] = false;
      const minValue2 = Math.min(.07, .1 * Math.hypot(point.x - point.sx, point.z - point.sz));
      point.lift = Math.max(0, value34 + (value5[2] + value5[7] * value44) * value43);
      if (!value6) {
        point.lift = Math.max(point.lift, minValue2 * motionSmoothstep(0, .5, value42) * motionSmoothstep(1, .55, Math.max(value42, tape.since[index16] / Math.max(.05, tape.since[index16] + tape.left[index16]))));
      }
      {
        const value50 = input.dt > 1e-4 ? Math.hypot(point.x - point.px, point.z - point.pz) / input.dt : 0;
        const value51 = motionSmoothstep(.03, .2, Math.hypot(point.x - value45, point.z - value46));
        const value52 = footClearance * motionSmoothstep(1.2, 6, value50) * Math.max(value51 * (value6 ? motionSmoothstep(1, .55, value42) : 1), value6 ? 0 : motionSmoothstep(.01, .07, tape.left[index16]));
        const skim = this.skim;
        skim[index16] += motionClamp(value52 - skim[index16], -1.7 * input.dt, 1.7 * input.dt);
        if (entering) {
          skim[index16] = 0;
        }
        if (skim[index16] > point.lift) {
          point.lift = skim[index16];
        }
      }
      if (this.mend[index16] > 0) {
        const value53 = 4 * value42 * (1 - value42);
        point.lift = Math.max(point.lift, this.mend[index16] * value53);
        point.pitch = Math.max(point.pitch, .5 * value53 * (1 - value42));
        if (value42 >= 1) {
          this.mend[index16] = 0;
        }
      }
      point.u = this.mend[index16] > 0 ? value42 : value6 ? Math.max(.9, value42) : motionUnit(tape.since[index16] / Math.max(.05, tape.since[index16] + tape.left[index16]));
      point.dur = Math.max(.1, tape.since[index16] + tape.left[index16]);
      if (value6 && (value42 >= 1 && (value49 || this.age[index16] > this.due[index16] + .06) || point.lift < .012 && this.mend[index16] <= 0 && (value42 >= 1 && Math.hypot(point.wx, point.wz) < 8 || value49 && value42 > .45 && Math.hypot(point.wx, point.wz) < 3))) {
        this.settles(index16, false);
        point.down = true;
        point.u = 1;
        point.lift = 0;
        point.since = 0;
        point.tug = false;
        point.pivot = false;
        value5[4] = 0;
        this.age[index16] = this.due[index16];
      }
    }
  }
  soon(velocity, acceleration, secondsAhead) {
    const predictedVelocity = velocity + acceleration * secondsAhead;
    if (velocity * acceleration < 0 && velocity * predictedVelocity < 0) {
      return 0;
    }
    return predictedVelocity;
  }
  spin(foot, yawDelta, pivotOffset) {
    const pivotX = foot.x + Math.sin(foot.yaw) * pivotOffset;
    const pivotZ = foot.z + Math.cos(foot.yaw) * pivotOffset;
    foot.yaw += yawDelta;
    foot.x = pivotX - Math.sin(foot.yaw) * pivotOffset;
    foot.z = pivotZ - Math.cos(foot.yaw) * pivotOffset;
  }
  gait(input, entering, sinYaw, cosYaw) {
    const speed = Math.max(input.speed, .01);
    const directionX = input.vx / speed;
    const directionZ = input.vz / speed;
    const lateralFraction = directionX * cosYaw - directionZ * sinYaw;
    if (entering) {
      let result2;
      const [point, point2] = this.f;
      const value4 = (point.x - point2.x) * directionX + (point.z - point2.z) * directionZ;
      if (point.down) {
        if (point2.down) {
          if (Math.abs(lateralFraction) > .7) {
            result2 = lateralFraction > 0 !== input.cross ? 0 : 1;
          } else {
            result2 = Math.abs(value4) < .05 ? input.cross ? 0 : 1 : value4 < 0 ? 0 : 1;
          }
        } else {
          result2 = 1;
        }
      } else {
        result2 = 0;
      }
      const enabled2 = !this.f[result2].down;
      const value5 = enabled2 ? .35 : 0;
      this.phase = input.duty + .02 + (1 - input.duty) * value5 + (result2 ? input.offset : 0);
      this.lift(result2, .2, 0);
      this.f[result2].from = value5;
      this.began = true;
    }
    const pelvisYaw2 = input.yaw + input.pelvis;
    const sideX = Math.cos(pelvisYaw2);
    const sideZ = -Math.sin(pelvisYaw2);
    const stanceTravel = speed * input.duty / input.cadence;
    const plantLead = Math.min(stanceTravel * input.ahead, input.reach);
    if (input.plant < .1) {
      this.outer = -1;
    } else {
      if (this.outer !== input.outside) {
        this.outer = input.outside;
        this.spent = false;
      }
    }
    const cutPlantWeight = this.spent ? 0 : input.plant;
    let phaseCorrection = 0;
    let cadenceScale = 1;
    if (!entering) {
      for (let index16 = 0; index16 < 2; index16++) {
        const value6 = this.f[index16];
        const value7 = index16 === input.outside ? cutPlantWeight : 0;
        let result3 = this.phase - (index16 ? input.offset : 0);
        result3 -= Math.floor(result3);
        if (value6.down && result3 < input.duty) {
          phaseCorrection = Math.max(phaseCorrection, value6.tug ? input.duty - result3 : (Math.max(estimateStanceProgress(value6, input, directionX, directionZ, stanceTravel, plantLead), motionSmoothstep(.5, .9, Math.abs(signedAngle(pelvisYaw2 - value6.yaw)))) * input.duty - result3) * (1 - Math.exp(-22 * input.dt)) * (1 - .8 * value7));
        } else {
          if (value6.down && result3 - input.duty > .4 * (1 - input.duty)) {
            phaseCorrection = Math.max(phaseCorrection, (1 - result3) * (1 - Math.exp(-22 * input.dt)));
          }
        }
        if (value7 > .05) {
          cadenceScale = value6.down ? 1 - .45 * value7 * motionSmoothstep(.2, .08, value6.since) : 1 + 1.7 * value7 * motionSmoothstep(.1, .4, value6.u);
        } else {
          if (!value6.down && value6.u > .4 && result3 < input.duty) {
            cadenceScale *= motionLerp(1, .1, motionSmoothstep(.25, .7, result3 / input.duty));
          }
        }
      }
    }
    const targetCadence = input.cadence * cadenceScale + Math.min(phaseCorrection / Math.max(input.dt, 1e-4), 3);
    this.beat = entering || input.dt < 1e-4 ? input.cadence : motionClamp(targetCadence, this.beat - 60 * input.dt, this.beat + 60 * input.dt);
    this.phase += this.beat * input.dt;
    this.phase -= Math.floor(this.phase);
    for (let index17 = 0; index17 < 2; index17++) {
      const point3 = this.f[index17];
      const value8 = index17 ? -1 : 1;
      const value9 = index17 === input.outside ? cutPlantWeight : 0;
      let result4 = this.phase - (index17 ? input.offset : 0);
      result4 -= Math.floor(result4);
      const value10 = value8 * input.width;
      const value11 = input.slide * (value8 * lateralFraction > 0 ? .03 : -.19 * input.leg) * Math.abs(lateralFraction);
      const value12 = plantLead + value11;
      if (!entering && point3.down && point3.tug && result4 < input.duty && speed > 1.5) {
        this.lift(index17, .2, 0);
        point3.from = (result4 - input.duty) / (1 - input.duty);
        if (index17 === this.outer) {
          this.spent = true;
        }
      }
      const value13 = result4 < input.duty && !(point3.from < 0 && point3.u < .5);
      const ratio = result4 / input.duty;
      if (value13 && point3.down) {
        const value14 = Math.abs((input.x - point3.x) * directionX + (input.z - point3.z) * directionZ + value12 - stanceTravel * ratio);
        if (ratio < .7 && value14 > .42 && value9 < .3 && point3.since > .12) {
          this.lift(index17, .2, 0);
          point3.pace = 1 / motionClamp(value14 / paceScale, .11, .2);
          point3.late = true;
        } else {
          point3.pitch = motionClamp(computeStancePitch(input, Math.max(ratio, estimateStanceProgress(point3, input, directionX, directionZ, stanceTravel, plantLead)), facingWeight(point3, directionX, directionZ)), point3.pitch - 11 * input.dt, point3.pitch + motionClamp((point3.tip || 0) + 600 * input.dt, 9, 24) * input.dt);
        }
        continue;
      }
      if (!value13 && (point3.down || point3.late)) {
        const value15 = point3.down ? (result4 - input.duty) / (1 - input.duty) : 0;
        if (value15 > .4 && !point3.tug) {
          continue;
        }
        this.lift(index17, .2, 0);
        if (value15 > .4) {
          point3.from = Math.min(value15, .6);
        }
        if (index17 === this.outer) {
          this.spent = true;
        }
      }
      point3.dur = (1 - input.duty) / input.cadence;
      const ratio2 = 1 / (point3.dur * (1 - point3.from));
      point3.pace = point3.pace ? point3.pace + Math.min(0, ratio2 - point3.pace) * (1 - Math.exp(-10 * input.dt)) : ratio2;
      let result5;
      let result6;
      const maxValue = Math.max(3, touchdownRate * (1 - point3.u) / Math.max(point3.lift, .01));
      if (value13) {
        point3.late = true;
        const minValue = Math.min(motionClamp(1.5 * point3.pace, 6, 10), maxValue);
        point3.u = Math.min(1, point3.u + minValue * input.dt);
        result5 = (1 - point3.u) / minValue;
        result6 = Math.max(value12 - stanceTravel * ratio - speed * result5, 0);
      } else {
        point3.u = motionUnit(motionClamp(((result4 - input.duty) / (1 - input.duty) - point3.from) / (1 - point3.from), point3.u + point3.pace * input.dt * .92, point3.u + Math.min(Math.max(point3.pace, 1 / point3.dur) * (2 + .8 * value9), Math.max(maxValue, point3.pace)) * input.dt));
        result5 = (1 - point3.u) * Math.min((1 - point3.from) * point3.dur, 1 / point3.pace) * (1 - .5 * value9);
        result6 = value12 * (1 - .6 * value9);
      }
      const value16 = point3.u;
      const minValue2 = Math.min(result5, .16);
      const value17 = input.vx + input.ax * minValue2;
      const value18 = input.vz + input.az * minValue2;
      const maxValue2 = Math.max(Math.hypot(value17, value18), .4);
      const value19 = motionLerp(directionX, value17 / maxValue2, .7);
      const value20 = motionLerp(directionZ, value18 / maxValue2, .7);
      const value21 = value10 * (1 - .5 * value9);
      const value22 = input.x + input.vx * result5 + input.ax * minValue2 * minValue2 * .5 + value19 * result6 + sideX * value21 - input.leanX - input.propX * value9;
      const value23 = input.z + input.vz * result5 + input.az * minValue2 * minValue2 * .5 + value20 * result6 + sideZ * value21 - input.leanZ - input.propZ * value9;
      if (!point3.gx && !point3.gz) {
        point3.gx = value22;
        point3.gz = value23;
      }
      const value24 = 1 - Math.exp(-26 * input.dt);
      point3.gx += (value22 - point3.gx) * value24;
      point3.gz += (value23 - point3.gz) * value24;
      const value25 = value16 * value16 * (3 - 2 * value16) + (point3.ex || point3.ez ? 0 : .3) * motionSmoothstep(1.5, 4.5, speed) * value16 * (1 - value16) * (1 - value16);
      const value26 = value16 * (1 - value16) * (1 - value16) * (1 - point3.from) * point3.dur;
      this.carry(point3, input, motionLerp(point3.sx, point3.gx, value25) + point3.ex * value26, motionLerp(point3.sz, point3.gz, value25) + point3.ez * value26);
      this.head(point3, pelvisYaw2 + value8 * input.toeOut + motionClamp(input.spin * (result5 + .06), -1.1, 1.1), motionSmoothstep(0, .8, value16));
      const value27 = 1 - Math.max(.55 * value9, .4 * input.plant);
      point3.lift = Math.max(0, Math.min(point3.slift * (1 - value16) * (1 - value16) + (input.heel[index17] * heelCurve(value16) + input.knee[index17] * kneeCurve(value16)) * value27, point3.lift + maxLiftRate * input.dt));
      const value28 = .27;
      const value29 = input.kickPitch * facingWeight(point3, directionX, directionZ);
      const value30 = value16 < value28 ? motionLerp(point3.spitch, value29, value16 / value28 * (2 - value16 / value28)) : motionLerp(value29, input.strike, motionSmoothstep(value28, .93, value16));
      this.pitch(point3, value30, input.dt);
      if (value16 >= 1) {
        this.plant(index17);
      }
    }
  }
  halt(input, entering, sinYaw, cosYaw) {
    const speed = input.speed;
    const pattern = stopStepPatterns[input.stop];
    const stepCount = pattern.length;
    if (entering) {
      if (speed > .05) {
        this.hx = input.vx / speed;
        this.hz = input.vz / speed;
      }
      this.hv = speed;
      for (let index16 = 0; index16 < 2; index16++) {
        const value4 = this.f[index16];
        if (!value4.down && value4.u > .5 && value4.wy <= 0 && value4.lift < .012 && !(value4.bend - value4.want > .2)) {
          this.plant(index16);
        }
      }
      const [point, point2] = this.f;
      const value5 = (point.x - point2.x) * this.hx + (point.z - point2.z) * this.hz;
      const value6 = this.hx * cosYaw - this.hz * sinYaw;
      this.next = Math.abs(value6) > .8 ? value6 > 0 ? 0 : 1 : point.down === point2.down ? (point.down ? value5 < 0 : point.u > point2.u) ? 0 : 1 : point.down ? 1 : 0;
      this.count = 0;
      this.done = false;
      this.caught = -1;
      this.last[0] = this.last[1] = noStopStep;
    }
    const {
      hx: directionX,
      hz: directionZ
    } = this;
    const stopDistance = estimateStoppingDistance(speed, input.brake);
    const sideX = Math.cos(input.yaw + input.pelvis);
    const sideZ = -Math.sin(input.yaw + input.pelvis);
    const lateralFraction = directionX * sideX + directionZ * sideZ;
    const movingBackward = directionX * sinYaw + directionZ * cosYaw < -.3;
    for (; this.count < stepCount;) {
      const first = this.next;
      const point3 = this.f[first];
      const value7 = this.f[1 - first];
      const value8 = input.stop === "jump" && this.count === 1;
      const matches = this.last[first] === noStopStep;
      if (!matches && !point3.down || !value8 && !(matches && !point3.down) && this.last[1 - first] !== noStopStep && !point3.tug && !(value7.down && value7.since > (input.stop === "chop" || this.last[1 - first] === extraStopStep ? .01 : .03))) {
        break;
      }
      let count = this.count;
      let result2 = this.aim(first, count, input, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
      if (count === 0 && this.over > .13 * input.leg) {
        result2 = this.aim(first, count = extraStopStep, input, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
      }
      this.next = 1 - first;
      if (count !== extraStopStep) {
        this.count++;
      }
      if (count > 0 && count === stepCount - 1 && point3.down && !point3.tug && Math.hypot(this.gx - point3.x, this.gz - point3.z) < .17 * input.leg) {
        this.last[first] = count;
        break;
      }
      if (count <= 0) {
        this.first = first;
      }
      this.lift(first, Math.max(result2, point3.down ? 0 : .05 + Math.max(0, (point3.bend - .6) / 18, point3.lift * .35), this.last[1 - first] !== noStopStep && !value7.down ? (1 - value7.u) * value7.dur + (value8 ? .02 : .05) : 0), (count === extraStopStep ? .05 : pattern[count][3]) * input.leg);
      this.last[first] = count;
    }
    for (let index17 = 0; index17 < 2; index17++) {
      const value9 = this.f[index17];
      const value10 = this.last[index17];
      if (value9.down) {
        if (value9.tug && this.count >= stepCount) {
          this.lift(index17, .13, .03);
          this.last[index17] = stepCount - 1;
        } else {
          value9.pitch *= Math.exp(-(value9.pitch < 0 ? 20 : 13) * input.dt);
        }
        continue;
      }
      if (value10 === noStopStep) {
        this.last[index17] = this.count ? Math.min(stepCount - 1, 1) : extraStopStep;
        continue;
      }
      value9.u = Math.min(1, value9.u + input.dt / value9.dur);
      const value11 = value9.u;
      const value12 = motionSmoothstep(0, 1, value11);
      const value13 = (1 - value11) * value9.dur;
      const value14 = value11 * (1 - value11) * (1 - value11) * value9.dur;
      this.goal(index17, value10, input, value13, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
      this.carry(value9, input, motionLerp(value9.sx, this.gx, value12) + value9.ex * value14, motionLerp(value9.sz, this.gz, value12) + value9.ez * value14);
      this.head(value9, input.yaw + input.pelvis + (index17 ? -1 : 1) * (value10 === extraStopStep ? .06 : pattern[value10][2]) * (1 - Math.abs(lateralFraction)), motionSmoothstep(0, .9, value11));
      value9.lift = Math.max(0, value9.slift * (1 - value11) * (1 - value11) + value9.ey * value14 + value9.h * 4 * value11 * (1 - value11));
      const value15 = value10 <= 0 && input.stop !== "jump" && !movingBackward ? -.3 : .04;
      this.pitch(value9, motionLerp(value9.spitch, value15, motionSmoothstep(0, .7, value11)), input.dt);
      if (value11 >= 1) {
        this.plant(index17);
        if (value10 === 0) {
          this.caught = 0;
        }
      }
    }
    this.done = this.count >= stepCount && this.f[0].down && this.f[1].down;
  }
  aim(footIndex, stepIndex, input, stopDistance, sideX, sideZ, lateralFraction, movingBackward) {
    const speed = input.speed;
    const deceleration = input.brake;
    const foot = this.f[footIndex];
    const [forwardOffset,,,, minDuration] = stopStepPatterns[input.stop][Math.max(stepIndex, 0)];
    this.goal(footIndex, stepIndex, input, .15, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
    let duration = motionClamp(Math.hypot(this.gx - foot.x, this.gz - foot.z) / (6.5 + speed * .55), (stepIndex === extraStopStep ? .08 : minDuration) * (speed < 2.2 ? 1.6 : 1), .24);
    if (input.stop === "jump" && stepIndex >= 0) {
      const value4 = speed * speed - 2 * deceleration * (stopDistance + (forwardOffset - .3) * input.leg);
      duration = motionClamp(value4 > 0 ? (speed - Math.sqrt(value4)) / deceleration : .3, minDuration, .3);
    }
    this.goal(footIndex, stepIndex, input, duration, stopDistance, sideX, sideZ, lateralFraction, movingBackward);
    return duration;
  }
  gx = 0;
  gz = 0;
  over = 0;
  goal(footIndex, stepIndex, input, secondsLeft, stopDistance, sideX, sideZ, lateralFraction, movingBackward) {
    const {
      hx: directionX,
      hz: directionZ
    } = this;
    const extraStep = stepIndex === extraStopStep;
    const [forwardOffset, halfWidth] = stopStepPatterns[input.stop][extraStep ? 0 : stepIndex];
    const sideSign = footIndex ? -1 : 1;
    const brakingSeconds = Math.min(secondsLeft, input.speed / input.brake);
    const leadingSide = sideSign * lateralFraction > 0;
    const lateralAmount = Math.abs(lateralFraction);
    const maxAdvance = input.speed * brakingSeconds - .5 * input.brake * brakingSeconds * brakingSeconds + (input.stop === "chop" ? .38 : .48) * input.leg;
    let advance = motionLerp(forwardOffset, leadingSide ? .2 : -.16, lateralAmount * lateralAmount) * (movingBackward ? .7 : 1) * input.leg * motionSmoothstep(.2, 3.4, this.hv) + stopDistance;
    this.over = advance - maxAdvance;
    if (extraStep || this.over > 0) {
      advance = Math.min(advance, maxAdvance);
    }
    if (extraStep && lateralAmount > .7 && !leadingSide) {
      advance = Math.min(advance, (this.f[1 - footIndex].x - input.x) * directionX + (this.f[1 - footIndex].z - input.z) * directionZ - .3 * input.leg);
    }
    this.gx = input.x + directionX * advance + sideX * sideSign * (extraStep ? .09 : halfWidth) * input.leg;
    this.gz = input.z + directionZ * advance + sideZ * sideSign * (extraStep ? .09 : halfWidth) * input.leg;
  }
  stand(input, sinYaw, cosYaw) {
    const filteredErrors = this.strays;
    let stepFoot = -1;
    let worstError = 1;
    let stepDistance = 0;
    this.asks = 0;
    for (let index16 = 0; index16 < 2; index16++) {
      const point = this.f[index16];
      const value4 = input.x + input.nx[index16] * cosYaw + input.nz[index16] * sinYaw - input.leanX;
      const value5 = input.z - input.nx[index16] * sinYaw + input.nz[index16] * cosYaw - input.leanZ;
      const value6 = input.yaw + input.nyaw[index16];
      if (!point.down) {
        this.swing(index16, input, value4, value5, value6 + motionClamp(input.spin * (1 - point.u) * point.dur, -.7, .7));
        if (point.u < .6) {
          this.asks = index16 ? -1 : 1;
        }
        continue;
      }
      const value7 = signedAngle(value6 - point.yaw);
      if (point.pivot ? Math.abs(value7) < .05 : Math.abs(value7) > .42) {
        point.pivot = !point.pivot;
      }
      if (point.pivot) {
        this.round(point, motionClamp(value7 * (1 - Math.exp(-9 * input.dt)), -7 * input.dt, 7 * input.dt), input);
      }
      const maxValue = Math.max(input.nheel[index16], point.pivot ? .2 : 0);
      point.pitch += (maxValue - point.pitch) * (1 - Math.exp(-(point.pivot ? 20 : 12) * input.dt));
      const value8 = value4 - point.x;
      const value9 = value5 - point.z;
      const distance = Math.hypot(value8, value9);
      const value10 = 1 - Math.exp(-(distance > replantDistance ? 40 : 5) * input.dt);
      const value11 = index16 * 2;
      filteredErrors[value11] += (value8 - filteredErrors[value11]) * value10;
      filteredErrors[value11 + 1] += (value9 - filteredErrors[value11 + 1]) * value10;
      if (point.since < replantSeconds && distance < replantDistance && Math.abs(value7) < 1) {
        continue;
      }
      const maxValue2 = Math.max(Math.hypot(filteredErrors[value11], filteredErrors[value11 + 1]) / input.patience, Math.abs(value7) / .75);
      if (maxValue2 > worstError) {
        worstError = maxValue2;
        stepFoot = index16;
        stepDistance = distance;
      }
    }
    if (stepFoot < 0 || !this.f[0].down || !this.f[1].down || this.f[1 - stepFoot].since <= .03) {
      this.waits = 0;
      return;
    }
    const footLoad = input.load * (stepFoot ? -1 : 1);
    this.waits += input.dt;
    this.asks = stepFoot ? -1 : 1;
    if (!(stepDistance < replantDistance && this.waits < (footLoad > .12 ? .3 : .14) / input.quick)) {
      this.waits = 0;
      filteredErrors[stepFoot * 2] = filteredErrors[stepFoot * 2 + 1] = 0;
      this.lift(stepFoot, motionClamp(.2 + stepDistance * .35, .2, .34) / input.quick, motionClamp(.022 + stepDistance * .14, .025, .12));
    }
  }
  round(foot, yawDelta, input) {
    const pivotRadius = input.leg * .16;
    const pivotX = foot.x + Math.sin(foot.yaw) * pivotRadius;
    const pivotZ = foot.z + Math.cos(foot.yaw) * pivotRadius;
    foot.yaw += yawDelta;
    foot.x = pivotX - Math.sin(foot.yaw) * pivotRadius;
    foot.z = pivotZ - Math.cos(foot.yaw) * pivotRadius;
  }
  swing(footIndex, input, targetX, targetZ, targetYaw) {
    const foot = this.f[footIndex];
    foot.u = Math.min(1, foot.u + input.dt / foot.dur);
    const progress = foot.u;
    const blend = motionSmoothstep(0, 1, progress);
    const secondsLeft = (1 - progress) * foot.dur;
    const velocityWeight = progress * (1 - progress) * (1 - progress) * foot.dur;
    foot.x = motionLerp(foot.sx, targetX + input.vx * secondsLeft, blend) + foot.ex * velocityWeight;
    foot.z = motionLerp(foot.sz, targetZ + input.vz * secondsLeft, blend) + foot.ez * velocityWeight;
    this.head(foot, targetYaw, blend);
    foot.lift = Math.max(0, foot.slift * (1 - progress) * (1 - progress) + foot.ey * velocityWeight + foot.h * 4 * progress * (1 - progress));
    foot.pitch = motionLerp(foot.spitch, input.nheel[footIndex], motionSmoothstep(0, .7, progress)) + .5 * Math.min(1, foot.h * 10) * Math.sin(Math.PI * Math.min(1, progress * 1.35)) * (1 - progress);
    if (progress >= 1) {
      this.plant(footIndex);
    }
  }
  script(input, steps, clipSeconds, mirror, rigScale, sinYaw, cosYaw) {
    for (let index16 = 0; index16 < 2; index16++) {
      const point = this.f[index16];
      let point2 = null;
      let result2 = null;
      let result3 = 0;
      for (let index17 = 0; index17 < steps.length; index17++) {
        const step = steps[index17];
        if ((step.f === "L" !== mirror ? 0 : 1) === index16) {
          if (clipSeconds >= step.t0) {
            point2 = step;
            result3++;
          } else {
            result2 ??= step;
          }
        }
      }
      if (point.down && point.tug && result2 && result2.t0 - clipSeconds < .22 || result2 && point.job === result2.t0) {
        point2 = result2;
      }
      const value4 = !point2 || point.job !== point2.t0;
      if (point2 && (value4 ? clipSeconds < point2.t1 : !point.down)) {
        const value5 = mirror ? -1 : 1;
        const value6 = point2.x * rigScale * value5;
        const value7 = point2.z * rigScale;
        const value8 = input.yaw + point2.yaw * value5 * (Math.PI / 180);
        let result4 = value4 ? point2.t1 - clipSeconds : point.t1 - clipSeconds;
        if (value4) {
          const distance = Math.hypot(input.x + input.vx * result4 + value6 * cosYaw + value7 * sinYaw - point.x, input.z + input.vz * result4 - value6 * sinYaw + value7 * cosYaw - point.z);
          const value9 = point.down && point2.h < 6;
          const value10 = Math.abs(signedAngle(value8 - point.yaw));
          if (value9 && result3 > 1 && distance < .075 && value10 < .3) {
            point.pitch = .42 * Math.sin(Math.PI * motionUnit((clipSeconds - point2.t0) / (point2.t1 - point2.t0)));
            continue;
          }
          if (point.down && distance < (value9 ? .11 : .02) && value10 < (value9 ? .35 : .09)) {
            continue;
          }
          result4 = Math.max(result4, .085, distance / paceScale);
          this.lift(index16, result4, point2.h * rigScale);
          point.job = point2.t0;
          point.t0 = clipSeconds - input.dt;
          point.t1 = clipSeconds + result4;
          point.turn = signedAngle(value8 - point.syaw);
          if (point2.way * value5 > 0 && point.turn < -.6) {
            point.turn += Math.PI * 2;
          } else {
            if (point2.way * value5 < 0 && point.turn > .6) {
              point.turn -= Math.PI * 2;
            }
          }
        }
        result4 = Math.max(0, result4);
        const value11 = input.x + input.vx * result4 + value6 * cosYaw + value7 * sinYaw;
        const value12 = input.z + input.vz * result4 - value6 * sinYaw + value7 * cosYaw;
        const value13 = motionUnit((clipSeconds - point.t0) / (point.t1 - point.t0));
        const value14 = motionSmoothstep(0, 1, value13);
        point.u = value13;
        const value15 = point2.out * rigScale * 4 * value13 * (1 - value13);
        const value16 = value13 * (1 - value13) * (1 - value13) * (point.t1 - point.t0);
        point.x = motionLerp(point.sx, value11, value14) + value15 * sinYaw + point.ex * value16;
        point.z = motionLerp(point.sz, value12, value14) + value15 * cosYaw + point.ez * value16;
        this.head(point, value8, value14);
        point.lift = Math.max(0, point.slift * (1 - value13) * (1 - value13) + point.ey * value16 + point2.h * rigScale * 4 * value13 * (1 - value13));
        point.pitch = motionLerp(point.spitch, point2.up * (Math.PI / 180), motionSmoothstep(0, .75, value13)) + point2.heel * (Math.PI / 180) * Math.sin(Math.PI * Math.min(1, value13 * 1.18));
        if (value13 >= 1) {
          this.plant(index16);
        }
        continue;
      }
      if (point.down && point.tug) {
        this.lift(index16, .17, .05);
      }
      if (!point.down) {
        if (point.lift < .02) {
          this.plant(index16);
        } else {
          this.swing(index16, input, input.x + input.nx[index16] * cosYaw + input.nz[index16] * sinYaw, input.z - input.nx[index16] * sinYaw + input.nz[index16] * cosYaw, input.yaw + input.nyaw[index16]);
        }
        continue;
      }
      point.pitch += ((point2 ? point2.up * (Math.PI / 180) : 0) - point.pitch) * (1 - Math.exp(-16 * input.dt));
    }
  }
}

export { FootPlacementController }
