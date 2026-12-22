// Display measurement, automatic resolution and quality control. See issues 041.

import { tickSeconds } from '../catalog/rules.js'
import { fitResolution, qualityPresets } from './graphics.js'

const interruptedFrameMs = 250;
const refreshHistorySize = 40;
const sampleQuantile = (sorted, count, percentile) => sorted[Math.min(count - 1, Math.floor(count * percentile))];
// Estimate the display period in milliseconds after 24 valid callbacks, then require three consecutive checks for a period over 5% shorter or 61 consecutive idle checks for one over 5% longer.
class RefreshEstimator {
  now = 1e3 / 60;
  display = 1e3 / 60;
  ring = new Float64Array(refreshHistorySize);
  sorted = new Float64Array(refreshHistorySize);
  n = 0;
  known = false;
  quicker = 0;
  slower = 0;
  observe(intervalMs, idle = false) {
    if (!(intervalMs > 1) || intervalMs > interruptedFrameMs) {
      return;
    }
    this.ring[this.n++ % refreshHistorySize] = intervalMs;
    const sampleCount2 = Math.min(this.n, refreshHistorySize);
    if (sampleCount2 < 8 || this.n % 4 || (this.sorted.set(this.ring), this.sorted.subarray(0, sampleCount2).sort(), this.now = this.refined(sampleQuantile(this.sorted, sampleCount2, .2), sampleCount2), sampleCount2 < 24)) {
      return;
    }
    const candidatePeriodMs = this.refined(sampleQuantile(this.sorted, sampleCount2, .12), sampleCount2);
    const periodRatio = candidatePeriodMs / this.display;
    this.quicker = periodRatio < .95 ? this.quicker + 1 : 0;
    this.slower = periodRatio > 1.05 && idle ? this.slower + 1 : 0;
    if (!this.known || this.quicker > 2 || this.slower > 60) {
      this.display = candidatePeriodMs;
      this.known = true;
      this.quicker = this.slower = 0;
    } else {
      if (periodRatio > .95 && periodRatio < 1.05) {
        this.display += (candidatePeriodMs - this.display) * .05;
      }
    }
  }
  refined(intervalMs, sampleCount2) {
    for (let index16 = 0; index16 < 3; index16++) {
      let result2 = 0;
      let result3 = 0;
      for (let index17 = 0; index17 < sampleCount2; index17++) {
        const ratio = this.ring[index17] / intervalMs;
        const rounded = Math.round(ratio);
        if (rounded >= 1 && rounded <= 4 && Math.abs(ratio - rounded) < .3) {
          result2 += this.ring[index17];
          result3 += rounded;
        }
      }
      if (result3 <= sampleCount2 * .4) {
        break;
      }
      intervalMs = result2 / result3;
    }
    return intervalMs;
  }
}
// Choose the integer number of display refreshes per rendered frame that minimizes logarithmic rate error, stopping the search below 83% of the requested fps.
function frameDivisor(frameMs, targetFps) {
  const displayHz = 1e3 / frameMs;
  const error = value => Math.abs(Math.log(displayHz / value / targetFps));
  let divisor = 1;
  for (let index = 2; displayHz / index >= targetFps * .83; index++) {
    if (error(index) < error(divisor)) {
      divisor = index;
    }
  }
  return divisor;
}
const cadenceHistoryMs = 400;
const minCadenceFrames = 12;
const maxCadenceFrames = 96;
const recentCadenceFrames = 8;
const maxFrameDebt = 2;
const maxFrameCredit = 4;
const correctionThreshold = 1.3;
const clampMagnitude = (value, limit) => Math.max(-limit, Math.min(limit, value));
const absorbDelay = (elapsed, tickMs) => elapsed * .04 + Math.max(0, elapsed - 1.5 * tickMs) * .16;
const snapTolerance = .01;
// Snap to a multiple or subdivision of the 60 Hz tick if the measured interval is within 1% of that candidate, returning zero otherwise.
function snapTickDuration(elapsedMs) {
  const tickMs = 1e3 * tickSeconds;
  const ratio = elapsedMs / tickMs;
  const rounded = ratio > .75 ? Math.round(ratio) * tickMs : tickMs / Math.round(1 / ratio);
  if (Math.abs(elapsedMs / rounded - 1) <= snapTolerance) {
    return rounded;
  }
  return 0;
}
// Smooth elapsed milliseconds on selected frames into steps of at most 0.1 seconds, clearing accumulated timing errors and excluding gaps over 250 ms from the cadence history.
class FramePacer {
  constructor(refreshEstimator) {
    this.refresh = refreshEstimator;
  }
  debt = 0;
  owed = 0;
  last = new Uint8Array(maxCadenceFrames).fill(1);
  unit = 0;
  sorted = new Uint8Array(maxCadenceFrames);
  n = maxCadenceFrames;
  next(elapsedMs) {
    const {
      now: callbackPeriodMs,
      display: displayPeriodMs
    } = this.refresh;
    const nearestRefreshCount = Math.round(callbackPeriodMs / displayPeriodMs);
    const basePeriodMs = nearestRefreshCount > 0 && Math.abs(callbackPeriodMs / displayPeriodMs / nearestRefreshCount - 1) < .05 ? displayPeriodMs : callbackPeriodMs;
    const snappedPeriodMs = snapTickDuration(basePeriodMs);
    const unitMs = snappedPeriodMs || basePeriodMs;
    const isLongGap = elapsedMs > interruptedFrameMs;
    const toUnitCount = value4 => Math.max(1, Math.min(200, Math.round(value4 / unitMs)));
    if (Math.abs(this.unit / unitMs - 1) > .05) {
      if (this.unit) {
        for (let index16 = 0; index16 < maxCadenceFrames; index16++) {
          this.last[index16] = toUnitCount(this.last[index16] * this.unit);
        }
      }
      this.unit = unitMs;
    }
    if (!isLongGap) {
      this.last[this.n++ % maxCadenceFrames] = toUnitCount(elapsedMs);
    }
    let nominalStepMs = this.usual(unitMs) * unitMs;
    if (isLongGap) {
      this.debt = this.owed = 0;
      return Math.min(nominalStepMs, 100) / 1e3;
    }
    let debtMs = this.debt + Math.max(elapsedMs, 0) - nominalStepMs;
    if (debtMs < -maxFrameCredit * unitMs) {
      nominalStepMs += debtMs + maxFrameCredit * unitMs;
      debtMs = -maxFrameCredit * unitMs;
    }
    debtMs = Math.min(debtMs, maxFrameDebt * unitMs);
    let stepAdjustmentMs = absorbDelay(debtMs, unitMs);
    let driftCorrectionMs = 0;
    if (snappedPeriodMs) {
      if (Math.abs(debtMs - this.owed) > correctionThreshold * unitMs) {
        this.owed += Math.round((debtMs - this.owed) / unitMs) * unitMs;
      }
      stepAdjustmentMs = clampMagnitude(this.owed, Math.max(.04 * unitMs, Math.abs(absorbDelay(this.owed, unitMs))));
      driftCorrectionMs = clampMagnitude(debtMs - this.owed, snapTolerance * nominalStepMs);
    }
    this.owed = snappedPeriodMs ? this.owed - stepAdjustmentMs : 0;
    this.debt = debtMs - stepAdjustmentMs - driftCorrectionMs;
    return Math.max(0, Math.min(nominalStepMs + stepAdjustmentMs, 100)) / 1e3;
  }
  usual(durationMs) {
    const windowLength = Math.max(minCadenceFrames, Math.min(maxCadenceFrames, Math.round(cadenceHistoryMs / durationMs)));
    const sortedCounts = this.sorted.subarray(0, windowLength);
    let recentMinimum = 255;
    let recentMaximum = 0;
    for (let index16 = 0; index16 < windowLength; index16++) {
      const value4 = sortedCounts[index16] = this.last[(this.n - 1 - index16) % maxCadenceFrames];
      if (index16 < recentCadenceFrames) {
        recentMinimum = Math.min(recentMinimum, value4);
        recentMaximum = Math.max(recentMaximum, value4);
      }
    }
    sortedCounts.sort();
    let retainedCount = windowLength;
    let totalUnits = 0;
    let runLength = 0;
    let modeFrequency = 0;
    let modeUnits = 1;
    for (; sortedCounts[retainedCount - 1] > 4 * sortedCounts[windowLength >> 1];) {
      retainedCount--;
    }
    if (retainedCount < windowLength * .75) {
      retainedCount = windowLength;
    }
    for (let index17 = 0; index17 < retainedCount; index17++) {
      runLength = index17 && sortedCounts[index17] === sortedCounts[index17 - 1] ? runLength + 1 : 1;
      totalUnits += sortedCounts[index17];
      if (runLength > modeFrequency) {
        modeFrequency = runLength;
        modeUnits = sortedCounts[index17];
      }
    }
    return Math.max(recentMinimum, Math.min(recentMaximum, modeFrequency >= retainedCount * .88 ? modeUnits : totalUnits / retainedCount));
  }
}
const qualityLevels = ["low", "medium", "high", "ultra"];
const highStep = 2;
const ultraStep = 3;
const minRenderScale = .6;
const scaleIncrement = .05;
const sampleWindowSeconds = .4;
const minWindowFrames = 10;
const gpuBenchmarks = [[/swiftshader|llvmpipe|softpipe|software|basic render/i, .001], [/gtx 980.*similar/i, .13], [/rtx\s*(pro|a)?\s*(5090|4090|6000)/i, .85], [/rtx\s*(5080|4080|3090)/i, .45], [/rtx\s*(5070|4070|3080)/i, .33], [/rtx\s*(5060|4060|3070|2080)/i, .2], [/rtx\s*(5050|4050|3060|2070|2060)/i, .13], [/rtx/i, .12], [/gtx\s*(1080|1070|1660)|titan/i, .1], [/gtx\s*(1060|1650|980|970)|quadro/i, .065], [/gtx|geforce/i, .035], [/(rx|radeon)\D{0,12}(9070|7900|6950|6900)/i, .45], [/(rx|radeon)\D{0,12}(9060|7800|7700|6800)/i, .3], [/(rx|radeon)\D{0,12}(7600|6700|6650|6600|5700)/i, .18], [/(rx|radeon)\D{0,12}(6500|5600|5500|vega\s*(56|64))/i, .1], [/(rx|radeon)\D{0,12}(5[89]0|570|480|470)/i, .075], [/radeon\D{0,8}(8[89]0m|7[68]0m|680m)/i, .045], [/radeon|amd/i, .02], [/arc.{0,8}(b|a7)/i, .18], [/arc/i, .045], [/iris|xe/i, .022], [/intel|uhd|hd graphics/i, .009], [/apple m\d+ (max|ultra)/i, .18], [/apple m\d+ pro/i, .085], [/apple m[3-9]/i, .055], [/apple m\d/i, .038], [/apple/i, .045], [/adreno\D{0,6}[78]\d\d|mali-g[67]\d\d|xclipse/i, .025], [/adreno|mali|powervr|videocore/i, .008]];
const renderCosts = [[.16, .09, .004], [.24, .09, .004], [.65, .115, .004], [1.15, .12, .004]];
const mirrorCosts = [.02, .018];
const targetLoad = .66;
const ultraTargetLoad = .5;
function detectGraphicsDevice(context) {
  let canvas = null;
  try {
    const value = context ?? (canvas = document.createElement("canvas").getContext("webgl2", {
      powerPreference: "high-performance"
    }));
    if (!value) {
      return "";
    }
    const extension = value.getExtension("WEBGL_debug_renderer_info");
    return String(value.getParameter(extension ? extension.UNMASKED_RENDERER_WEBGL : value.RENDERER) ?? "");
  } catch {
    return "";
  } finally {
    canvas?.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
const measureRenderLoads = (width, height, pixelRatio) => qualityLevels.map(item => {
  const value = fitResolution(qualityPresets[item], width, height, pixelRatio);
  return [value.w * value.h * value.scale * value.scale / 1e6, value.w * value.h / 1e6];
});
const predictFrameCost = (step, scale, loads) => renderCosts[step][0] + renderCosts[step][1] * loads[step][0] * scale * scale + renderCosts[step][2] * loads[step][1];
// Cap the combined scene and postprocessing milliseconds using the measured postprocessing time and the modeled cost ratio at this quality and dynamic scale.
const estimateMirrorBudget = (available, budget, step, scale, loads) => Math.min(available, budget * mirrorAllowance * predictFrameCost(step, scale, loads) / (mirrorCosts[0] + mirrorCosts[1] * loads[step][0] * scale * scale));
const mirrorAllowance = 1.5;
// Use the renderer and pixel counts to try Ultra at full scale within half the frame budget, then High through Low at scales from 1 to 0.70 within 66%, falling back to Low at 0.60.
function initialQuality(renderer = rendererName(), width = window.innerWidth, height = window.innerHeight, pixelRatio = window.devicePixelRatio || 1, frameMs = 1e3 / 60) {
  const powerFactor = /laptop|mobile|max-q/i.test(renderer) ? .65 : 1;
  const throughput = (gpuBenchmarks.find(([item]) => item.test(renderer))?.[1] ?? .06) * powerFactor;
  const loads = measureRenderLoads(width, height, pixelRatio);
  const fits = (first, second) => predictFrameCost(first, second, loads) / throughput <= frameMs * (first === ultraStep ? ultraTargetLoad : targetLoad);
  if (fits(ultraStep, 1)) {
    return {
      quality: "ultra",
      scale: 1
    };
  }
  for (let index = highStep; index >= 0; index--) {
    for (let index2 = 1; index2 > .69; index2 -= scaleIncrement) {
      if (fits(index, index2)) {
        return {
          quality: qualityLevels[index],
          scale: floorRenderScale(index2)
        };
      }
    }
  }
  return {
    quality: "low",
    scale: minRenderScale
  };
}
let cachedRendererName = null;
const rendererName = () => cachedRendererName ??= detectGraphicsDevice();
const qualityCacheKey = "rimlight.picture.v1";
const qualityFingerprint = (width, height, pixelRatio) => `${rendererName()}|${Math.round(Math.sqrt(width * height) * pixelRatio / 200)}`;
// Accept only a matching renderer and size bucket, a known quality and a scale that converts to 0.60–1, rounding down in 0.05 steps with a small tolerance and returning null on failure.
function readQualityCache(width = window.innerWidth, height = window.innerHeight, pixelRatio = window.devicePixelRatio || 1) {
  try {
    const value = JSON.parse(localStorage.getItem(qualityCacheKey) ?? "null");
    const quality = qualityLevels.find(item => item === value?.quality);
    const value2 = Number(value?.scale);
    if (quality && value.on === qualityFingerprint(width, height, pixelRatio) && value2 >= minRenderScale && value2 <= 1) {
      return {
        quality,
        scale: floorRenderScale(value2)
      };
    }
    return null;
  } catch {
    return null;
  }
}
// Try to save quality and scale under rimlight.picture.v1 with a tag combining the renderer name and round(sqrt(cssWidth × cssHeight) × devicePixelRatio / 200).
const writeQualityCache = (quality, width, height, pixelRatio) => {
  try {
    localStorage.setItem(qualityCacheKey, JSON.stringify({
      on: qualityFingerprint(width, height, pixelRatio),
      ...quality
    }));
  } catch {}
};
// Split WebGL queries at the scene callback, poll completed pairs in order and convert nanoseconds to milliseconds only for non-disjoint results from the current generation.
class GpuTimer {
  scene = 0;
  after = 0;
  gl;
  ext;
  free = [];
  waiting = [];
  open = null;
  first = null;
  age = 0;
  constructor(gl) {
    this.gl = gl;
    this.ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  }
  begin() {
    if (!(!this.ext || this.open || this.waiting.length > 5)) {
      this.start();
    }
  }
  split() {
    if (!(!this.ext || !this.open || this.first)) {
      this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
      this.first = this.open;
      this.open = null;
      this.start();
      if (!this.open) {
        this.free.push(this.first);
        this.first = null;
      }
    }
  }
  end() {
    if (!(!this.ext || !this.open)) {
      this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
      if (this.first) {
        this.waiting.push({
          scene: this.first,
          after: this.open,
          age: this.age
        });
      } else {
        this.free.push(this.open);
      }
      this.open = this.first = null;
    }
  }
  start() {
    const query = this.free.pop() ?? this.gl.createQuery();
    if (query) {
      this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, query);
    }
    this.open = query;
  }
  poll() {
    const pendingPair = this.waiting[0];
    const gl = this.gl;
    if (!this.ext || !pendingPair || !gl.getQueryParameter(pendingPair.after, gl.QUERY_RESULT_AVAILABLE) || (this.waiting.shift(), this.free.push(pendingPair.scene, pendingPair.after), gl.getParameter(this.ext.GPU_DISJOINT_EXT) || pendingPair.age !== this.age)) {
      return false;
    }
    this.scene = gl.getQueryParameter(pendingPair.scene, gl.QUERY_RESULT) / 1e6;
    this.after = gl.getQueryParameter(pendingPair.after, gl.QUERY_RESULT) / 1e6;
    return true;
  }
  turn() {
    this.age++;
  }
  forget() {
    this.free = [];
    this.waiting = [];
    this.open = this.first = null;
    this.ext = this.gl.getExtension("EXT_disjoint_timer_query_webgl2");
  }
}
// Keep a bounded ring of millisecond samples and compute the mean, fraction strictly above a threshold and indexed quantiles without sorting the history in place.
class FrameSamples {
  v;
  sorted;
  n = 0;
  constructor(size) {
    this.v = new Float32Array(size);
    this.sorted = new Float32Array(size);
  }
  push(sample) {
    this.v[this.n++ % this.v.length] = sample;
  }
  get last() {
    if (this.n) {
      return this.v[(this.n - 1) % this.v.length];
    }
    return 0;
  }
  get count() {
    return Math.min(this.n, this.v.length);
  }
  get mean() {
    const sampleCount2 = this.count;
    let totalMs = 0;
    for (let index16 = 0; index16 < sampleCount2; index16++) {
      totalMs += this.v[index16];
    }
    if (sampleCount2) {
      return totalMs / sampleCount2;
    }
    return 0;
  }
  above(threshold) {
    const sampleCount2 = this.count;
    let exceedances = 0;
    for (let index16 = 0; index16 < sampleCount2; index16++) {
      if (this.v[index16] > threshold) {
        exceedances++;
      }
    }
    if (sampleCount2) {
      return exceedances / sampleCount2;
    }
    return 0;
  }
  part(fraction) {
    const sampleCount2 = this.count;
    if (sampleCount2) {
      this.sorted.set(this.v);
      return this.sorted.subarray(0, sampleCount2).sort()[Math.min(sampleCount2 - 1, Math.floor(fraction * sampleCount2))];
    }
    return 0;
  }
  clear() {
    this.n = 0;
  }
}
const sameQualityStep = (current, candidate) => current.step === candidate.step && Math.abs(current.scale - candidate.scale) < .001;
const floorRenderScale = scale => Math.round(Math.floor(scale / scaleIncrement + .01) * scaleIncrement * 100) / 100;
const gpuLoadThreshold = .72;
// Try lowering scale or quality for GPU overload or unexplained lateness, test disabling mirrors for high script or raw GPU time without confirmed GPU overload, and roll back ineffective trials before delaying retries.
class QualityPolicy {
  constructor(initialStep, maximumStep, megapixelsByQuality, homeStep = initialStep) {
    this.step = initialStep;
    this.best = maximumStep;
    this.loads = megapixelsByQuality;
    this.home = homeStep;
  }
  scale = 1;
  mirrored = false;
  plain = false;
  without = 0;
  clock = 0;
  wait = 0;
  poor = 0;
  clean = 0;
  changed = 0;
  began = 0;
  late = 0;
  frame = 1;
  longLate = 0;
  trial = null;
  deaf = {
    card: 0,
    script: 0,
    guess: 0
  };
  patience = {
    card: 20,
    script: 30,
    guess: 30
  };
  rose = -1 / 0;
  tooMuch = 1 / 0;
  banned = 0;
  penalty = 20;
  nerve = 1;
  blind = false;
  need = 0;
  resize(megapixelsByQuality) {
    this.loads = megapixelsByQuality;
  }
  judge(sample) {
    this.clock += sample.seconds;
    if (this.clock > this.banned) {
      this.tooMuch = 1 / 0;
    }
    if (this.wait > 0) {
      this.wait -= sample.seconds;
      return false;
    }
    const smoothingWeight = Math.min(1, sample.seconds / 1.2);
    this.late += (sample.late - this.late) * smoothingWeight;
    this.frame += (sample.frame - this.frame) * smoothingWeight;
    this.longLate += (sample.late - this.longLate) * (smoothingWeight * .15);
    this.poor = sample.late > .3 ? this.poor + 2 : sample.late > .08 ? this.poor + 1 : 0;
    this.clean = sample.late > .08 ? 0 : sample.late > .04 ? this.clean * .7 : this.clean + sample.seconds;
    const gpuLoadRatio = this.blind ? -1 : sample.card;
    this.need = gpuLoadRatio < 0 ? 0 : Math.max(this.need * .97, gpuLoadRatio / this.cost(this));
    if (this.trial) {
      const value4 = this.settle(this.trial, sample, gpuLoadRatio);
      if (value4 !== null) {
        return value4;
      }
    }
    return this.poor > 0 && this.down(sample, gpuLoadRatio) || this.up(gpuLoadRatio);
  }
  get steady() {
    return this.clock - this.changed;
  }
  get here() {
    return {
      step: this.step,
      scale: this.scale
    };
  }
  cost(candidate) {
    return predictFrameCost(candidate.step, candidate.scale, this.loads);
  }
  rank(candidate) {
    return candidate.step * 10 + candidate.scale;
  }
  open(candidate) {
    return this.rank(candidate) < this.tooMuch - .001;
  }
  go(candidate) {
    this.wait = candidate.step === this.step ? 0 : .3;
    this.step = candidate.step;
    this.scale = candidate.scale;
    this.changed = this.clock;
    this.poor = 0;
    this.clean = 0;
    this.need = 0;
    return true;
  }
  fit(limit) {
    const costBudget = this.cost(this) * limit;
    for (let step = this.step; step >= 0; step--) {
      const [renderCost, renderCost2, renderCost3] = renderCosts[step];
      const [load, load2] = this.loads[step];
      const scale = floorRenderScale(Math.min(step === this.step ? this.scale : 1, Math.sqrt(Math.max(0, costBudget - renderCost - renderCost3 * load2) / (renderCost2 * load))));
      if (scale >= minRenderScale) {
        return {
          step,
          scale
        };
      }
    }
    return {
      step: 0,
      scale: minRenderScale
    };
  }
  down(sample, load) {
    const gpuOverloaded = load > gpuLoadThreshold;
    const scriptOrRawGpuOverloaded = Math.max(sample.script, sample.sending) > .85 && !gpuOverloaded;
    const canRetry = value4 => this.clock >= this.deaf[value4];
    if ((gpuOverloaded || load < 0) && !scriptOrRawGpuOverloaded && this.clock - this.rose < 8 && this.poor > 1) {
      this.forbid(load);
    }
    if (gpuOverloaded) {
      return canRetry("card") && this.less("card", load, Math.min(.9, targetLoad / load));
    }
    if (scriptOrRawGpuOverloaded) {
      if (!this.mirrored || this.plain || this.poor < 6 || !canRetry("script")) {
        return false;
      }
      this.try("script", this.here, Math.max(sample.script, sample.sending));
      this.plain = true;
      return this.go(this.here);
    }
    if (!canRetry("guess")) {
      return false;
    }
    if (this.late > .7 && this.poor >= (load < 0 ? 3 : 20)) {
      return this.less("guess", 0, targetLoad / (1 + Math.min(1, Math.max(0, sample.frame - 1)) * .5));
    }
    const frequentLateFrames = this.longLate > .1;
    if (load >= 0 || this.longLate < .06 || this.steady < (frequentLateFrames ? 4 : 10) || !this.step && this.scale <= minRenderScale + .001) {
      return false;
    }
    if (this.clock - this.rose < 40) {
      this.forbid(load);
    }
    this.try("guess", this.here, 0, this.longLate > .15 ? 8 : 20);
    return this.go(this.scale > minRenderScale + .001 ? {
      step: this.step,
      scale: Math.max(minRenderScale, floorRenderScale(this.scale * .85))
    } : {
      step: this.step - 1,
      scale: .9
    });
  }
  forbid(candidate) {
    this.tooMuch = Math.min(this.tooMuch, this.rank(this));
    this.banned = this.clock + this.penalty * (candidate < 0 ? 3 : 1);
    this.penalty = Math.min(this.penalty * 2.5, 600);
    this.rose = -1 / 0;
    this.nerve = 1;
    this.deaf.card = this.deaf.guess = 0;
  }
  try(reason, previousPicture, baselineLoadRatio, requiredWindows = 3) {
    return this.trial = {
      from: previousPicture,
      why: reason,
      load: baselineLoadRatio,
      late: requiredWindows > 3 ? this.longLate : this.late,
      frame: this.frame,
      gain: 0,
      seen: 0,
      lates: 0,
      frames: 0,
      loads: 0,
      need: requiredWindows
    };
  }
  less(cause, load, ratio) {
    const currentPicture = this.here;
    let candidate = this.fit(ratio);
    if (sameQualityStep(candidate, currentPicture)) {
      if (currentPicture.scale <= minRenderScale + .001) {
        return false;
      }
      candidate = {
        step: currentPicture.step,
        scale: Math.max(minRenderScale, floorRenderScale(currentPicture.scale - scaleIncrement))
      };
    }
    const trial = this.trial?.why === cause ? this.trial : this.try(cause, currentPicture, load);
    trial.gain = 1 - this.cost(candidate) / this.cost(trial.from);
    trial.seen = trial.lates = trial.frames = trial.loads = 0;
    return this.go(candidate);
  }
  settle(trial, sample, load) {
    const canReduceFurther = this.step > 0 || this.scale > minRenderScale + .001;
    trial.seen++;
    trial.lates += sample.late;
    trial.frames += sample.frame;
    trial.loads += Math.max(sample.script, sample.sending);
    if (trial.why === "card") {
      if (sample.late <= .05 || sample.late < trial.late * .6 || sample.frame < trial.frame * .93) {
        if (load > gpuLoadThreshold && sample.late > .08) {
          trial.seen = 0;
        } else {
          this.trial = null;
        }
        return null;
      }
      if (canReduceFurther && load > gpuLoadThreshold && load < trial.load * (1 - .35 * trial.gain)) {
        return null;
      }
      if (trial.seen < 2) {
        return false;
      }
    } else {
      if (trial.seen < trial.need) {
        return false;
      }
      const ratio = trial.lates / trial.seen;
      const ratio2 = trial.frames / trial.seen;
      if (trial.why === "script" ? trial.loads / trial.seen < trial.load * .93 && ratio < trial.late * .8 : ratio < trial.late * .5 || trial.need === 3 && ratio2 - 1 < (trial.frame - 1) * .55) {
        if (trial.why === "guess" && load >= 0) {
          this.blind = true;
        }
        if (trial.why === "script") {
          this.without = this.clock + 900;
        }
        this.trial = null;
        return null;
      }
      if (trial.why === "guess" && trial.need === 3 && load < 0 && canReduceFurther && trial.gain < .5) {
        return null;
      }
    }
    this.trial = null;
    if (trial.why === "script") {
      this.plain = false;
    }
    this.deaf[trial.why] = this.clock + this.patience[trial.why];
    this.patience[trial.why] = Math.min(this.patience[trial.why] * 3, 900);
    return this.go(trial.from);
  }
  up(sample) {
    const atFullScale = this.scale > .999;
    const targetStep = Math.max(this.step, this.home);
    if (atFullScale && this.step >= targetStep) {
      return false;
    }
    const predictGpuLoad = value4 => sample < 0 ? 1 / 0 : this.need * this.cost(value4);
    const fitsBudget = value4 => this.open(value4) && predictGpuLoad(value4) < (value4.step === ultraStep ? ultraTargetLoad : targetLoad - .04);
    let candidate = null;
    for (let index16 = 1; index16 > this.scale + .001 && !candidate; index16 -= scaleIncrement) {
      const options2 = {
        step: this.step,
        scale: floorRenderScale(index16)
      };
      if (fitsBudget(options2)) {
        candidate = options2;
      }
    }
    if (atFullScale || candidate && candidate.scale > .999) {
      for (let step = targetStep; step > this.step; step--) {
        if (fitsBudget({
          step,
          scale: 1
        })) {
          candidate = {
            step,
            scale: 1
          };
          break;
        }
      }
    }
    if (candidate) {
      if ((predictGpuLoad(candidate) < .5 ? this.clock - this.changed : this.clean) < (this.clock - this.began < 4 ? .35 : candidate.step > this.step ? 8 : 2.5)) {
        return false;
      }
    } else {
      candidate = atFullScale ? {
        step: this.step + 1,
        scale: .8
      } : {
        step: this.step,
        scale: floorRenderScale(Math.min(1, this.scale + 2 * scaleIncrement * this.nerve))
      };
      if (!this.open(candidate) || this.clean < (sample < 0 ? 6 : 20) || sample >= 0 && predictGpuLoad(candidate) > .85) {
        return false;
      }
      this.nerve = Math.min(this.nerve * 2, 4);
    }
    this.rose = this.clock;
    return this.go(candidate);
  }
  raise() {
    if (this.scale < .999 || this.steady < 15) {
      return false;
    }
    let nextStep = this.step;
    if (this.need > 0) {
      for (let step = this.step + 1; step <= this.best; step++) {
        if (this.open({
          step,
          scale: 1
        }) && this.need * this.cost({
          step,
          scale: 1
        }) < (step === ultraStep ? ultraTargetLoad : targetLoad - .04)) {
          nextStep = step;
        }
      }
    } else {
      if (this.step < highStep && this.clean > 15 && this.open({
        step: this.step + 1,
        scale: 1
      })) {
        nextStep++;
      }
    }
    if (nextStep === this.step) {
      return false;
    }
    this.home = nextStep;
    this.rose = this.clock;
    return this.go({
      step: nextStep,
      scale: 1
    });
  }
  forget(step = this.step, full = true) {
    this.home = Math.max(step, full ? 0 : this.home);
    this.step = step;
    this.plain = !full && this.clock < this.without;
    this.trial = null;
    this.poor = this.clean = this.wait = this.late = this.longLate = this.need = 0;
    this.frame = 1;
    this.changed = this.began = this.clock;
    this.nerve = 1;
    this.blind = false;
    for (const item26 of ["card", "script", "guess"]) {
      this.deaf[item26] = 0;
    }
    if (full) {
      this.rose = -1 / 0;
      this.tooMuch = 1 / 0;
      this.banned = 0;
      this.penalty = 20;
      this.patience.card = 20;
      this.patience.script = this.patience.guess = 30;
    }
  }
}
// Compare timings to the selected frame budget after at least 0.4 seconds and 10 frames, requiring one GPU pair per five frames for GPU estimates and suspending adaptation while held or on fixed quality.
class QualityGovernor {
  constructor(gfx, isAuto, options2) {
    this.gfx = gfx;
    this.isAuto = isAuto;
    this.o = options2;
    this.timer = new GpuTimer(gfx.renderer.getContext());
    gfx.onScene = () => this.timer.split();
    this.refresh = options2.refresh ?? new RefreshEstimator();
    this.seen = gfx.quality;
    this.balance = new QualityPolicy(qualityLevels.indexOf(gfx.quality), ultraStep, gfx.window(measureRenderLoads));
    this.balance.scale = gfx.dynamicScale;
    this.known = !!readQualityCache();
  }
  cpuT = new FrameSamples(120);
  sceneT = new FrameSamples(120);
  afterT = new FrameSamples(120);
  frameT = new FrameSamples(120);
  long = {
    cpu: new FrameSamples(150),
    gpu: new FrameSamples(150),
    frame: new FrameSamples(150)
  };
  timer;
  balance;
  refresh;
  live = {
    cpu: 0,
    gpu: 0,
    card: 0,
    frame: 16.7,
    fps: 60,
    refresh: 16.7,
    scale: 1,
    quality: "high"
  };
  began = 0;
  span = 0;
  skip = .35;
  held = false;
  seen;
  size = 0;
  wasLost = false;
  known;
  panel = null;
  get quality() {
    return this.gfx.quality;
  }
  get stats() {
    return this.live;
  }
  begin(elapsed) {
    const graphics = this.gfx;
    if (graphics.lost) {
      this.wasLost = true;
      return;
    }
    if (this.wasLost) {
      this.wasLost = false;
      this.timer.forget();
      this.reset();
    }
    const canvasPixels = graphics.canvas.width * graphics.canvas.height;
    if (graphics.quality !== this.seen || canvasPixels !== this.size) {
      this.seen = graphics.quality;
      this.size = canvasPixels;
      this.balance.resize(graphics.window(measureRenderLoads));
      this.balance.forget(qualityLevels.indexOf(graphics.quality));
      graphics.mirrors = true;
      this.start();
    }
    if (graphics.dynamicScale !== 1 && !this.isAuto()) {
      this.balance.scale = 1;
      graphics.setDynamicScale(1);
    }
    const elapsedMs = elapsed * 1e3;
    for (this.o.refresh || this.refresh.observe(elapsedMs, this.idle); this.timer.poll();) {
      if (this.skip <= 0) {
        this.sceneT.push(this.timer.scene);
        this.afterT.push(this.timer.after);
        this.long.gpu.push(this.timer.scene + this.timer.after);
      }
    }
    if (elapsedMs > 0 && elapsedMs < 1e3) {
      if (this.skip > 0) {
        this.skip -= elapsed;
      } else {
        this.frameT.push(elapsedMs);
        this.long.frame.push(elapsedMs);
        this.span += elapsed;
      }
    }
    this.began = performance.now();
    this.timer.begin();
  }
  end() {
    if (this.gfx.lost) {
      return;
    }
    this.timer.end();
    const scriptMs = performance.now() - this.began;
    if (this.skip <= 0) {
      this.cpuT.push(scriptMs);
      this.long.cpu.push(scriptMs);
    }
    const stats = this.live;
    const smoothingWeight = .06;
    stats.cpu += (scriptMs - stats.cpu) * smoothingWeight;
    if (this.long.gpu.n) {
      stats.gpu += (this.long.gpu.last - stats.gpu) * smoothingWeight;
    }
    if (this.frameT.n) {
      stats.frame += (this.frameT.last - stats.frame) * smoothingWeight;
    }
    stats.fps = 1e3 / Math.max(stats.frame, .1);
    stats.scale = this.gfx.renderScale;
    stats.quality = this.gfx.quality;
    stats.refresh = this.refresh.display;
    if (this.span >= sampleWindowSeconds && this.frameT.n >= minWindowFrames) {
      this.verdict();
    }
    this.panel?.draw(this.long, stats, this.gfx);
  }
  get idle() {
    const stats = this.live;
    return Math.max(stats.cpu, stats.card) < .6 * stats.frame;
  }
  verdict() {
    const policy = this.balance;
    const frameStride = this.o.every?.() ?? 1;
    const frameBudgetMs = this.refresh.display * frameStride;
    const medianScriptMs = this.cpuT.part(.5);
    let gpuLoad = -1;
    let uncappedGpuRatio = -1;
    if (this.afterT.n * 5 >= this.frameT.n) {
      const value4 = this.afterT.part(.3);
      const value5 = this.sceneT.part(.4) + value4;
      gpuLoad = estimateMirrorBudget(value5, value4, policy.step, policy.scale, this.gfx.window(measureRenderLoads));
      uncappedGpuRatio = value5 / frameBudgetMs;
      this.live.card = gpuLoad;
      gpuLoad /= Math.max(frameBudgetMs, medianScriptMs * 1.05);
    }
    const sample = {
      seconds: this.span,
      late: this.frameT.above(frameBudgetMs + .5 * this.refresh.display),
      frame: this.frameT.mean / frameBudgetMs,
      card: gpuLoad,
      script: medianScriptMs / frameBudgetMs,
      sending: uncappedGpuRatio
    };
    this.clear();
    if (!(this.held || !this.isAuto())) {
      policy.mirrored = this.o.mirrored?.() ?? false;
      if (policy.judge(sample)) {
        this.apply();
      }
    }
  }
  apply() {
    const graphics = this.gfx;
    const quality = qualityLevels[this.balance.step];
    graphics.mirrors = !this.balance.plain;
    if (quality !== graphics.quality) {
      graphics.dynamicScale = this.balance.scale;
      graphics.setQuality(quality);
      this.seen = quality;
      this.size = graphics.canvas.width * graphics.canvas.height;
      this.balance.resize(graphics.window(measureRenderLoads));
      this.o.onChange?.(quality);
    } else {
      graphics.setDynamicScale(this.balance.scale);
    }
    this.timer.turn();
    this.skip = .12;
  }
  clear() {
    this.cpuT.clear();
    this.sceneT.clear();
    this.afterT.clear();
    this.frameT.clear();
    this.span = 0;
  }
  start() {
    this.clear();
    this.timer.turn();
    this.skip = .35;
  }
  hold() {
    this.held = true;
    if (this.known || !this.isAuto()) {
      return;
    }
    const estimate = this.gfx.window((x, y, z) => initialQuality(undefined, x, y, z, this.refresh.display * (this.o.every?.() ?? 1)));
    const policy = this.balance;
    const estimatedStep = qualityLevels.indexOf(estimate.quality);
    if (!(estimatedStep > policy.step || estimatedStep === policy.step && estimate.scale >= policy.scale)) {
      policy.scale = estimate.scale;
      policy.forget(estimatedStep);
      this.apply();
    }
  }
  reset() {
    this.held = false;
    this.balance.forget(undefined, false);
    this.gfx.mirrors = !this.balance.plain;
    this.start();
  }
  rest() {
    const policy = this.balance;
    if (!(!this.isAuto() || policy.steady < 15)) {
      this.known = true;
      if (policy.raise()) {
        this.apply();
      }
      this.gfx.window((x, y, z) => writeQualityCache({
        quality: this.gfx.quality,
        scale: policy.scale
      }, x, y, z));
    }
  }
  overlay(show = !this.panel) {
    if (show !== !!this.panel) {
      if (show) {
        this.panel = new PerformanceOverlay();
      } else {
        this.panel?.remove();
        this.panel = null;
      }
    }
  }
  dispose() {
    this.overlay(false);
    this.gfx.onScene = null;
  }
}
// Pass the renderer, live Auto predicate and optional shared refresh estimator, stride and mirror callbacks to the governor so it can budget for frames selected by the application.
const createQualityGovernor = (graphics, isAuto, options2 = {}) => new QualityGovernor(graphics, isAuto, options2);
// Draw timing histories, scene dimensions and render counts on the separate perf canvas on the first call and every eighth call thereafter.
class PerformanceOverlay {
  c = document.createElement("canvas");
  g;
  tick = 0;
  constructor() {
    this.c.width = 560;
    this.c.height = 220;
    this.c.style.cssText = "position:fixed;left:12px;bottom:12px;width:280px;height:110px;z-index:9999;pointer-events:none;border-left:2px solid #ff8a1f;background:#0b0a12e0";
    this.g = this.c.getContext("2d");
    document.body.append(this.c);
  }
  draw(series, stats, graphics) {
    if (this.tick++ % 8) {
      return;
    }
    const context = this.g;
    const width = this.c.width;
    const height = this.c.height;
    context.clearRect(0, 0, width, height);
    context.font = "600 22px ui-monospace, Consolas, monospace";
    context.fillStyle = "#f4efe6";
    const renderInfo = graphics.renderer.info.render;
    context.fillText(`${stats.fps.toFixed(0)} fps  cpu ${stats.cpu.toFixed(2)}  gpu ${stats.gpu ? stats.gpu.toFixed(2) : "-"} ms`, 16, 30);
    context.fillStyle = "#f4efe6a0";
    context.fillText(`${stats.quality} ${Math.round(stats.scale * 100)}%  ${graphics.sceneRT.width}x${graphics.sceneRT.height}  ${renderInfo.calls} calls  ${(renderInfo.triangles / 1e3).toFixed(0)}k`, 16, 58);
    const baselineY = height - 10;
    const heightForMs = value4 => Math.min(value4, 25) * 5.2;
    context.strokeStyle = "#ffffff30";
    context.beginPath();
    context.moveTo(0, baselineY - heightForMs(16.7));
    context.lineTo(width, baselineY - heightForMs(16.7));
    context.moveTo(0, baselineY - heightForMs(8.3));
    context.lineTo(width, baselineY - heightForMs(8.3));
    context.stroke();
    const plotHistory = (first, strokeStyle) => {
      const minValue = Math.min(first.n, first.v.length);
      context.strokeStyle = strokeStyle;
      context.lineWidth = 2;
      context.beginPath();
      for (let index16 = 0; index16 < minValue; index16++) {
        const value4 = index16 / (first.v.length - 1) * width;
        const value5 = baselineY - heightForMs(first.v[(first.n - minValue + index16) % first.v.length]);
        if (index16) {
          context.lineTo(value4, value5);
        } else {
          context.moveTo(value4, value5);
        }
      }
      context.stroke();
    };
    plotHistory(series.frame, "#ffffff50");
    plotHistory(series.gpu, "#4fc3ff");
    plotHistory(series.cpu, "#ff8a1f");
  }
  remove() {
    this.c.remove();
  }
}

export { FramePacer, RefreshEstimator, createQualityGovernor, frameDivisor, initialQuality, readQualityCache }
