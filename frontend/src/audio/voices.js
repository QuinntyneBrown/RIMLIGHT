// Court and athlete sound recipes, cues and mixer events. See issues 082, 086.

import { alignSampleTime } from './parameters.js'

// Align cached sounds to sample frames, bend only non-looping voices and reclaim capacity from the lowest eligible priority, breaking ties by earliest end time.
class EffectVoicePool {
  constructor(context, bank, capacity) {
    this.ctx = context;
    this.bank = bank;
    this.cap = capacity;
  }
  live = [];
  bend = 1;
  play(bufferKey, options2) {
    const buffer = this.bank.get(bufferKey);
    if (!buffer || options2.gain < 6e-4 || this.count >= this.cap && !this.steal(options2.prio)) {
      return null;
    }
    const {
      ctx: context
    } = this;
    const now = context.currentTime;
    const startTime = alignSampleTime(Math.max(options2.at ?? 0, now), context.sampleRate);
    const baseRate = options2.rate ?? 1;
    const source = context.createBufferSource();
    const gainNode = context.createGain();
    source.buffer = buffer;
    source.loop = !!options2.loop;
    source.playbackRate.value = baseRate * (options2.loop ? 1 : this.bend);
    if (options2.fadeIn) {
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(options2.gain, startTime + options2.fadeIn);
    } else {
      gainNode.gain.value = options2.gain;
    }
    source.connect(gainNode);
    let outputNode = gainNode;
    if (options2.pan && Math.abs(options2.pan) > .03) {
      const stereoPanner = context.createStereoPanner();
      stereoPanner.pan.value = options2.pan;
      gainNode.connect(stereoPanner);
      outputNode = stereoPanner;
    }
    outputNode.connect(options2.to);
    source.start(startTime);
    const voice = {
      src: source,
      g: gainNode,
      last: outputNode,
      prio: options2.prio,
      rate: baseRate,
      loop: !!options2.loop,
      end: options2.loop ? 1 / 0 : startTime + buffer.duration / source.playbackRate.value + .05
    };
    this.live.push(voice);
    return voice;
  }
  stop(voice, timeConstant = .02) {
    const now = this.ctx.currentTime;
    voice.g.gain.cancelScheduledValues(now);
    voice.g.gain.setTargetAtTime(0, now, timeConstant);
    voice.end = Math.min(voice.end, now + timeConstant * 7);
    voice.src.stop(voice.end);
    voice.loop = false;
    voice.prio = -1;
  }
  setBend(rateMultiplier) {
    if (Math.abs(rateMultiplier - this.bend) < .01) {
      return;
    }
    const now = this.ctx.currentTime;
    for (const item26 of this.live) {
      if (!item26.loop) {
        item26.src.playbackRate.setTargetAtTime(item26.rate * rateMultiplier, now, .05);
        item26.end = now + (item26.end - now) * (this.bend / Math.min(rateMultiplier, this.bend));
      }
    }
    this.bend = rateMultiplier;
  }
  tick() {
    const now = this.ctx.currentTime;
    for (let index16 = this.live.length - 1; index16 >= 0; index16--) {
      if (this.live[index16].end < now) {
        this.live[index16].last.disconnect();
        this.live[index16] = this.live[this.live.length - 1];
        this.live.pop();
      }
    }
  }
  get count() {
    let activeCount = 0;
    for (const item26 of this.live) {
      if (item26.prio >= 0) {
        activeCount++;
      }
    }
    return activeCount;
  }
  steal(incomingPriority) {
    let candidate = null;
    for (const item26 of this.live) {
      if (!item26.loop && item26.prio >= 0 && item26.prio <= incomingPriority && (!candidate || item26.prio < candidate.prio || item26.prio === candidate.prio && item26.end < candidate.end)) {
        candidate = item26;
      }
    }
    if (!candidate || incomingPriority === 0 && candidate.prio === 0) {
      return false;
    }
    this.stop(candidate, .008);
    return true;
  }
}

export { EffectVoicePool }
