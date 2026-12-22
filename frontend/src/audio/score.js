// Procedural score tables, instruments and beat scheduling. See issues 085.

import { proceduralScoresById } from './scores.js'
import { compileProceduralScore, patternForMode, rewindCueSeconds } from './notation.js'
import { decibelsToGain } from './synthesis.js'
import { alignSampleTime, createLowPass, hardSectionBoostDb, scratchRestSeconds, slamResponseDb, smoothParameter, spinDownFadeSeconds, spinDownReleaseSeconds, spinDownTimeConstant } from './parameters.js'
import { limiterCurve } from './mixer.js'
import { createRecordEffectJobs, getSongAccompaniment } from './accompaniment.js'
import { LicensedMusicDeck } from './music.js'

const intensityThresholds = [.3, .5, .72];
const intensityHysteresis = .07;
const stemReverbSends = {
  mid: .5,
  top: .2
};
const sparseSections = /^(intro|brk)/;
const hookSections = /^H/;
const lastEarlyStep = 12;
const delayHeadroom = 1.6;
const awakeBars = 4;
const minimumScheduleSeconds = .3;
const chokeFadeSeconds = .0012;
const gainSlewSeconds = .004;
const vinylLevelDb = -26.5;
const randomDeviation = range => (Math.random() * 2 - 1) * range;
const compiledScores = new Map();
function scoreForCue(cue) {
  let result = compiledScores.get(cue);
  if (!result && proceduralScoresById[cue]) {
    compiledScores.set(cue, result = compileProceduralScore(proceduralScoresById[cue]));
  }
  return result ?? null;
}
// Schedule swung 16-step bars up to the audio deadline, holding the last play bar until it is less than 300 ms away if the next section is unready and keeping chord marks even for steps more than 20 ms late.
class ProceduralScoreDeck {
  constructor(audioContext, sampleBank, musicSelection, compiledTrack, playbackHooks, dryOutput, reverbOutput, startTime, formIndex = 0) {
    this.ctx = audioContext;
    this.bank = sampleBank;
    this.bill = musicSelection;
    this.track = compiledTrack;
    this.hooks = playbackHooks;
    const {
      def: score
    } = compiledTrack;
    const createGain = (value4 = 1) => {
      const gain2 = audioContext.createGain();
      gain2.gain.value = value4;
      return gain2;
    };
    this.starts = startTime;
    this.entry = formIndex;
    this.section = compiledTrack.sections.get(compiledTrack.form[formIndex]);
    this.out = createGain(decibelsToGain(score.trim ?? 0));
    this.verb = createGain(decibelsToGain(score.trim ?? 0));
    this.out.connect(dryOutput);
    this.verb.connect(reverbOutput);
    this.duck = createGain();
    this.duck.connect(this.out);
    this.tone = createLowPass(audioContext, this.open);
    this.tone.connect(this.duck);
    const {
      steps: echoSteps,
      fb: feedbackGain,
      lp: lowpassHz,
      hp: highpassHz = 200
    } = score.echo;
    const delaySeconds = echoSteps * compiledTrack.step;
    const echoHighpass = audioContext.createBiquadFilter();
    const echoLowpass = createLowPass(audioContext, lowpassHz);
    const echoMerger = audioContext.createChannelMerger(2);
    echoHighpass.type = "highpass";
    echoHighpass.frequency.value = highpassHz;
    echoHighpass.Q.value = -3;
    echoHighpass.channelCount = 1;
    echoHighpass.channelCountMode = "explicit";
    echoHighpass.connect(echoLowpass);
    this.echoIn = echoHighpass;
    let delayInput = echoLowpass;
    for (let index16 = 0; index16 < 2; index16++) {
      const delay = audioContext.createDelay(delaySeconds * delayHeadroom);
      const gain = createGain(feedbackGain);
      delay.delayTime.value = delaySeconds;
      delayInput.connect(delay);
      delay.connect(echoMerger, 0, index16);
      delay.connect(gain);
      delayInput = gain;
      this.delays.push(delay);
      this.feedback.push(gain);
    }
    delayInput.connect(echoLowpass);
    this.echoOut = createGain();
    echoMerger.connect(this.echoOut).connect(this.out);
    const stereoDelay = audioContext.createDelay(.02);
    const polarityInverter = createGain(-1);
    const stereoMerger = audioContext.createChannelMerger(2);
    const midSend = createGain(stemReverbSends.mid);
    const topSend = createGain(stemReverbSends.top);
    stereoDelay.delayTime.value = .0137;
    stereoDelay.channelCount = 1;
    stereoDelay.channelCountMode = "explicit";
    this.tone.connect(midSend).connect(stereoDelay);
    topSend.connect(stereoDelay);
    stereoDelay.connect(stereoMerger, 0, 0);
    stereoDelay.connect(polarityInverter).connect(stereoMerger, 0, 1);
    stereoMerger.connect(this.out);
    this.dust = createGain(this.dusty);
    this.dust.connect(this.out);
    this.dust.connect(midSend);
    const sendGains = [new Map(), new Map()];
    const getSendGain = (x, y, z) => {
      const rounded = Math.round(Math.log2(y * 10) * 1.5);
      let result2 = sendGains[x].get(rounded);
      if (!result2) {
        sendGains[x].set(rounded, result2 = createGain(.1 * Math.pow(2, rounded / 1.5)));
        result2.connect(z);
      }
      return result2;
    };
    const drumShaper = audioContext.createWaveShaper();
    drumShaper.curve = limiterCurve(.28, .72);
    drumShaper.connect(this.out);
    const outputsByStem = {
      drum: [drumShaper],
      fx: [this.out],
      top: [this.out, topSend],
      bass: [this.duck],
      mid: [this.tone]
    };
    this.strips = compiledTrack.parts.map(({
      name: item26,
      def
    }) => {
      const to = [...outputsByStem[def.stem]];
      const value4 = def.pan ? 1.41 : 1;
      if (def.echo) {
        to.push(getSendGain(0, def.echo * value4, this.echoIn));
      }
      if (def.verb) {
        to.push(getSendGain(1, def.verb * value4, this.verb));
      }
      return {
        def,
        to,
        gain: decibelsToGain(def.db + (score.mix?.[def.stem] ?? 0) + (def.stem === "drum" ? 1.5 : 0)),
        last: -1,
        group: def.choke ?? (def.kind === "chop" ? item26 : null)
      };
    });
  }
  mode = "play";
  count = 0;
  level = 0;
  energy = .2;
  missed = 0;
  started = false;
  dead = 1 / 0;
  starts;
  marks = [];
  out;
  verb;
  duck;
  tone;
  dust;
  needle = null;
  echoIn;
  echoOut;
  delays = [];
  feedback = [];
  strips;
  voices = [];
  mouths = new Map();
  turned = new Map();
  queue = null;
  qi = 0;
  section;
  entry = 0;
  bar = 0;
  s = 0;
  t = 0;
  lastFill = -1;
  leaving = false;
  open = 6e3;
  rate = 1;
  target = 1;
  back = -1;
  rested = 0;
  awake = -1;
  get where() {
    return `${this.section.name}:${this.bar + 1}.${this.s >> 2} L${this.level}`;
  }
  get tempo() {
    return this.track.def.bpm * this.rate / (this.track.def.half ? 2 : 1);
  }
  get dusty() {
    const {
      dust: dustDb = vinylLevelDb,
      trim: trimDb = 0
    } = this.track.def;
    return decibelsToGain(dustDb - trimDb);
  }
  tick(now, scheduleUntil) {
    if (!this.started) {
      if (scheduleUntil < this.starts || !this.ready(this.section)) {
        return;
      }
      this.started = true;
      this.t = this.starts = Math.max(now + .05, this.starts);
      this.hooks.onRecord(null);
    }
    const vinylBuffer = this.needle ? undefined : this.bank.get(this.track.dust);
    if (vinylBuffer) {
      const node = this.needle = this.ctx.createBufferSource();
      node.buffer = vinylBuffer;
      node.loop = true;
      node.connect(this.dust);
      node.start();
    }
    if (this.rate !== this.target) {
      this.rate += (this.target - this.rate) * .35;
      if (Math.abs(this.rate - this.target) < .005) {
        this.rate = this.target;
      }
    }
    for (let index16 = this.voices.length - 1; index16 >= 0; index16--) {
      if (this.voices[index16].end < now) {
        this.voices[index16].g.disconnect();
        this.voices[index16] = this.voices[this.voices.length - 1];
        this.voices.pop();
      }
    }
    for (; this.marks.length > 1 && this.marks[1].t < now - 1;) {
      this.marks.shift();
    }
    for (; this.t < scheduleUntil && this.t < this.dead && (this.t < now + minimumScheduleSeconds || !this.early());) {
      this.step(now);
    }
  }
  early() {
    const {
      form,
      sections
    } = this.track;
    return this.mode === "play" && this.s === 0 && this.bar === this.section.bars - 1 && !this.ready(sections.get(form[this.entry + 1] ?? form[1]));
  }
  ready(section) {
    return this.bank.progress(this.track.jobs, section.ready) === 1;
  }
  span(stepIndex) {
    const swing = this.track.def.swing;
    return this.track.step * 2 * (stepIndex & 1 ? 1 - swing : swing) / this.rate;
  }
  step(now) {
    if (!this.queue) {
      this.enterBar();
    }
    const {
      s: stepIndex
    } = this;
    const stepSeconds = this.span(stepIndex);
    const stepsPerBeat = this.track.def.half ? 8 : 4;
    const tooLate = this.t < now - .02;
    const cues = this.queue;
    for (; this.qi < cues.length && cues[this.qi].at < stepIndex + 1;) {
      const cue = cues[this.qi++];
      if (!tooLate) {
        this.cue(cue, this.t + (cue.at - stepIndex) * stepSeconds, now);
      }
    }
    this.mark(this.t, stepSeconds, stepIndex, this.count, this.bar);
    if (stepIndex % stepsPerBeat === 0 && !tooLate) {
      this.hooks.onBeat(this.t, stepsPerBeat === 4 ? stepIndex >> 2 : (this.bar & 1) * 2 + (stepIndex >> 3), this.mode);
    }
    this.t += stepSeconds;
    if (++this.s === 16) {
      this.s = 0;
      this.count++;
      this.queue = null;
      this.nextBar();
    }
  }
  mark(stepTime, stepSeconds, stepIndex, barCount, sectionBar) {
    const barsPerCycle = this.track.def.half ? 2 : 1;
    this.marks.push({
      t: stepTime,
      len: stepSeconds,
      step: stepIndex,
      bar: barCount,
      chord: this.chord(),
      pos: (stepIndex + (barsPerCycle === 2 ? (sectionBar & 1) * 16 : 0)) / (16 * barsPerCycle),
      span: 1 / (16 * barsPerCycle)
    });
  }
  chord() {
    const barChords = this.section.chords[Math.min(this.bar, this.section.chords.length - 1)];
    return barChords[Math.min(barChords.length - 1, Math.floor(this.s / 16 * barChords.length))];
  }
  go(mode, sectionName) {
    if (this.mode === "dark" && mode !== "dark") {
      this.dust.gain.setTargetAtTime(this.dusty, this.t, .01);
    }
    if (this.mode === "hard" != (mode === "hard") && this.dead === 1 / 0) {
      this.out.gain.setTargetAtTime(decibelsToGain((this.track.def.trim ?? 0) + (mode === "hard" ? hardSectionBoostDb : 0)), this.t, gainSlewSeconds);
    }
    this.mode = mode;
    this.section = this.track.sections.get(sectionName);
    this.bar = 0;
  }
  forward(sectionPattern = /./) {
    const {
      form,
      sections
    } = this.track;
    for (let index16 = 0, entry = this.entry; index16 < form.length; index16++) {
      if (entry = entry + 1 < form.length ? entry + 1 : 1, !!sectionPattern.test(form[entry])) {
        if (!this.ready(sections.get(form[entry]))) {
          break;
        }
        this.entry = entry;
        this.go("play", form[entry]);
        return true;
      }
    }
    return false;
  }
  nextBar() {
    if (this.leaving) {
      this.leaving = false;
      this.go("exit", "exit");
      return;
    }
    if (!(++this.bar < this.section.bars)) {
      this.bar = 0;
      if (this.mode === "dark") {
        this.go("hard", "hard");
        this.hooks.onDrop(this.t);
      } else {
        if (this.mode === "exit") {
          this.cut(this.t, .02);
          this.go("play", this.track.def.ret);
          this.entry = this.track.form.indexOf(this.track.def.ret);
        } else {
          if (this.mode === "play") {
            this.forward();
          }
        }
      }
    }
  }
  enterBar() {
    const {
      section,
      bar: barIndex
    } = this;
    const {
      fills,
      def: score
    } = this.track;
    let effectiveLevel = 0;
    intensityThresholds.forEach((item26, index16) => {
      if (this.energy >= item26 - (this.level > index16 ? intensityHysteresis : 0)) {
        effectiveLevel = index16 + 1;
      }
    });
    this.level = effectiveLevel;
    if (this.count < this.awake) {
      effectiveLevel = Math.min(3, effectiveLevel + 1);
    }
    const cutoffHz = (this.mode === "play" && score.shade ? patternForMode(score.shade, section.name) : 0) || 4600 * Math.pow(2, 1.6 * this.energy);
    if (Math.abs(Math.log2(cutoffHz / this.open)) > .08) {
      this.open = cutoffHz;
      smoothParameter(this.tone.frequency, cutoffHz, this.t, .03);
    }
    let barCues = section.cues[barIndex];
    if (this.mode === "play" && (barCues = barCues.filter(item26 => {
      const def = this.strips[item26.part].def;
      return effectiveLevel >= (def.min ?? 0) && effectiveLevel <= (def.max ?? 9);
    }), fills.length && section.bars >= 4 && barIndex === section.bars - 1 && !sparseSections.test(section.name))) {
      let lastFill = Math.floor(Math.random() * fills.length);
      if (lastFill === this.lastFill) {
        lastFill = (lastFill + 1) % fills.length;
      }
      this.lastFill = lastFill;
      const {
        parts,
        stop: at
      } = fills[lastFill];
      barCues = barCues.filter(item26 => !parts[item26.part] && item26.at < at).concat(...parts.filter(item26 => item26));
      if (at < 16) {
        barCues.push({
          at,
          len: 0,
          v: 0,
          part: -1,
          keys: [],
          notes: [],
          hush: new Set(parts.flatMap((first, second) => first ? [second] : []))
        });
      }
      barCues.sort((left, right) => left.at - right.at || left.part - right.part);
    }
    for (this.strips.forEach(({
      def: item26,
      group: item27
    }, index16) => {
      if (item26.kind === "chop" && !barCues.some(item28 => item28.part === index16 && item28.at === 0)) {
        this.shut(item27, this.t, chokeFadeSeconds);
      }
    }), this.queue = barCues, this.qi = 0; this.qi < barCues.length && barCues[this.qi].at < this.s;) {
      this.qi++;
    }
  }
  cue(cue, cueTime, now) {
    if (cue.hush) {
      for (const voice of this.voices) {
        if (voice.part >= 0 && !cue.hush.has(voice.part)) {
          this.end(voice, cueTime, gainSlewSeconds);
        }
      }
      return;
    }
    const strip = this.strips[cue.part];
    const part = strip.def;
    if (cue.only) {
      if (cue.only === "stop") {
        this.shut(strip.group, cueTime, chokeFadeSeconds);
      }
      return;
    }
    let takeIndex = 0;
    if (cue.keys.length > 1) {
      takeIndex = Math.floor(Math.random() * cue.keys.length);
      if (takeIndex === strip.last) {
        takeIndex = (takeIndex + 1) % cue.keys.length;
      }
      strip.last = takeIndex;
    }
    const sourceBuffer = this.bank.get(cue.keys[takeIndex]);
    const playbackBuffer = sourceBuffer && cue.turn ? this.turn(cue, sourceBuffer, cue.turn) : sourceBuffer;
    const startTime = Math.max(now + .002, cueTime + ((part.late ?? 0) + randomDeviation(part.human ?? 0)) / 1e3);
    if (strip.group) {
      this.shut(strip.group, startTime, cue.cut ? chokeFadeSeconds : gainSlewSeconds);
    }
    if (!playbackBuffer) {
      if ((part.min ?? 0) < 2) {
        this.missed++;
      }
      return;
    }
    const voice2 = this.sound(playbackBuffer, startTime, Math.pow(cue.v, part.kind === "drum" ? 1.5 : 1.2) * strip.gain * (cue.cut ? 1 : 1 + randomDeviation(.06)), strip.to, cue.part, cue.cut);
    if (strip.group) {
      this.mouths.set(strip.group, voice2);
    }
    if (part.duck) {
      const gain = this.duck.gain;
      gain.setTargetAtTime(1 - part.duck * cue.v, startTime, .004);
      gain.setTargetAtTime(1, startTime + .085, .075);
    }
  }
  turn(cue, sourceBuffer, {
    from: offsetSeconds,
    long: durationSeconds
  }) {
    let reversedBuffer = this.turned.get(cue);
    if (reversedBuffer) {
      return reversedBuffer;
    }
    const {
      sampleRate,
      numberOfChannels: channelCount,
      length: sourceFrames
    } = sourceBuffer;
    const frameCount = Math.round(durationSeconds * sampleRate);
    const lastFrame = Math.round(offsetSeconds * sampleRate) + frameCount - 1;
    this.turned.set(cue, reversedBuffer = this.ctx.createBuffer(channelCount, frameCount, sampleRate));
    for (let index16 = 0; index16 < channelCount; index16++) {
      const channelData = sourceBuffer.getChannelData(index16);
      const channelData2 = reversedBuffer.getChannelData(index16);
      for (let index17 = 0; index17 < frameCount; index17++) {
        channelData2[index17] = channelData[(lastFrame - index17) % sourceFrames];
      }
    }
    return reversedBuffer;
  }
  sound(buffer, startTime, gain, outputs, partIndex = -1, cut) {
    startTime = alignSampleTime(startTime, this.ctx.sampleRate);
    const source = this.ctx.createBufferSource();
    const voiceGain = this.ctx.createGain();
    const cutRate = cut?.rate ?? 1;
    const playbackRate = this.rate * cutRate;
    const brakeSeconds = cut?.brake;
    source.buffer = buffer;
    if (playbackRate !== 1) {
      source.playbackRate.value = playbackRate;
    }
    if (brakeSeconds) {
      source.playbackRate.setTargetAtTime(0, startTime + brakeSeconds * .1, brakeSeconds * .28);
    } else {
      if (this.rate !== this.target) {
        source.playbackRate.setTargetAtTime(this.target * cutRate, this.ctx.currentTime, .05);
      }
    }
    source.connect(voiceGain);
    for (const output of outputs) {
      voiceGain.connect(output);
    }
    if (cut) {
      source.loop = true;
      voiceGain.gain.setValueAtTime(0, startTime);
      voiceGain.gain.linearRampToValueAtTime(gain, startTime + .0015);
      source.start(startTime, cut.off);
    } else {
      voiceGain.gain.value = gain;
      source.start(startTime);
    }
    const voice = {
      src: source,
      g: voiceGain,
      from: startTime,
      end: cut ? 1 / 0 : startTime + buffer.duration / Math.min(this.rate, this.target) + .05,
      part: partIndex,
      rate: cutRate,
      held: !!brakeSeconds
    };
    this.voices.push(voice);
    return voice;
  }
  end(voice, stopTime, fadeTimeConstant) {
    if (!(voice.end <= stopTime)) {
      if (voice.from >= stopTime) {
        voice.src.stop(stopTime);
        voice.end = stopTime;
        return;
      }
      voice.g.gain.setTargetAtTime(0, Math.max(stopTime, voice.from + .0016), fadeTimeConstant);
      voice.end = Math.min(voice.end, stopTime + fadeTimeConstant * 8 + .002);
      voice.src.stop(voice.end);
    }
  }
  shut(chokeGroup, stopTime, fadeTimeConstant) {
    const voice = this.mouths.get(chokeGroup);
    if (voice) {
      this.mouths.delete(chokeGroup);
      this.end(voice, stopTime, fadeTimeConstant);
    }
  }
  recall(cancelFrom) {
    for (const voice of this.voices) {
      if (voice.from >= cancelFrom) {
        this.end(voice, cancelFrom, 0);
      }
    }
    for (; this.marks.length && this.marks[this.marks.length - 1].t >= cancelFrom;) {
      this.marks.pop();
    }
    this.duck.gain.cancelScheduledValues(cancelFrom);
    this.duck.gain.setTargetAtTime(1, cancelFrom, .02);
  }
  cut(cutTime, fadeTimeConstant) {
    this.recall(cutTime);
    for (const voice of this.voices) {
      if (voice.from < cutTime) {
        this.end(voice, cutTime, fadeTimeConstant);
      }
    }
    this.mouths.clear();
  }
  drop(now, brakeVoices) {
    if (!this.started || this.mode !== "play" && this.mode !== "hard" || this.leaving || now < this.rested) {
      return 0;
    }
    const {
      track
    } = this;
    const cutTime = now + .008;
    const stepsPerBeat = track.def.half ? 8 : 4;
    const isEligibleBeat = (first, second) => first % stepsPerBeat === 0 && second >= cutTime + spinDownReleaseSeconds;
    for (; !this.marks.some(item26 => isEligibleBeat(item26.step, item26.t)) && !isEligibleBeat(this.s, this.t);) {
      const value4 = this.span(this.s);
      this.mark(this.t, value4, this.s, this.count, this.bar);
      this.t += value4;
      if (++this.s === 16) {
        this.s = 0;
        this.count++;
        this.bar++;
      }
    }
    const returnTime = this.marks.find(item26 => isEligibleBeat(item26.step, item26.t))?.t ?? this.t;
    const retainedMarks = this.marks.filter(item26 => item26.t < returnTime);
    if (brakeVoices) {
      for (const voice of this.voices) {
        if (voice.from < cutTime && voice.end > cutTime) {
          voice.rate *= .03;
          voice.src.playbackRate.cancelScheduledValues(cutTime);
          voice.src.playbackRate.setTargetAtTime(this.target * voice.rate, cutTime, spinDownTimeConstant);
        }
      }
    }
    this.cut(cutTime, brakeVoices ? spinDownFadeSeconds : .006);
    this.dust.gain.cancelScheduledValues(cutTime);
    this.dust.gain.setTargetAtTime(0, cutTime, gainSlewSeconds);
    this.dust.gain.setTargetAtTime(this.dusty, returnTime, .01);
    if (brakeVoices) {
      for (const voice2 of this.voices) {
        if (voice2.from < cutTime) {
          this.end(voice2, returnTime - .03, gainSlewSeconds);
        }
      }
    }
    this.marks.splice(0, this.marks.length, ...retainedMarks);
    this.count = (retainedMarks[retainedMarks.length - 1]?.bar ?? this.count) + 1;
    this.t = returnTime;
    this.s = 0;
    this.queue = null;
    if (this.mode === "hard" || hookSections.test(this.section.name) || !this.forward(hookSections)) {
      this.go(this.mode, this.section.name);
    }
    this.back = returnTime;
    this.rested = returnTime + scratchRestSeconds;
    this.awake = this.count + awakeBars;
    const {
      slam: slamKeys,
      pick: scratchOptions,
      back: rewindKey,
      shout: shoutKeys
    } = track.answers;
    const playResponse = (x, y, z, w = [this.out, this.verb]) => {
      const value5 = this.bank.get(x);
      if (value5) {
        this.sound(value5, y, decibelsToGain(z), w);
      }
    };
    slamKeys.forEach((item26, index16) => playResponse(item26, returnTime, slamResponseDb[index16]));
    const responseRoll = Math.random();
    const scratch = scratchOptions[returnTime - cutTime > 5 * track.step + .25 ? 1 : 0];
    if (brakeVoices && responseRoll < .7) {
      playResponse(rewindKey, returnTime - rewindCueSeconds, -13);
    } else {
      if (responseRoll < .45) {
        playResponse(scratch.key, returnTime - scratch.lead * track.step, -12);
      } else {
        if (responseRoll < .75) {
          playResponse(shoutKeys[Math.floor(Math.random() * shoutKeys.length)], returnTime, -10);
        }
      }
    }
    return returnTime;
  }
  dark(now, skipToHard) {
    if (!this.started || this.bill.house) {
      return;
    }
    const cutTime = now + .015;
    this.cut(cutTime, .01);
    this.dust.gain.cancelScheduledValues(cutTime);
    this.dust.gain.setTargetAtTime(skipToHard ? this.dusty : 0, cutTime, gainSlewSeconds);
    for (const item26 of [this.echoOut, ...this.feedback]) {
      item26.gain.cancelScheduledValues(cutTime);
      item26.gain.setTargetAtTime(0, cutTime, .01);
      item26.gain.setTargetAtTime(item26 === this.echoOut ? 1 : this.track.def.echo.fb, cutTime + .8, .05);
    }
    this.leaving = false;
    this.back = -1;
    this.s = 0;
    this.t = cutTime + .02;
    this.queue = null;
    this.go(skipToHard ? "hard" : "dark", skipToHard ? "hard" : "dark");
  }
  light(now) {
    if (this.mode !== "dark" && this.mode !== "hard") {
      return;
    }
    const exitMark = this.marks.find(item26 => item26.t > now + .03 && item26.step <= lastEarlyStep);
    if (exitMark) {
      this.recall(exitMark.t - .012);
      this.t = exitMark.t;
      this.s = exitMark.step;
      this.count = exitMark.bar;
    }
    if (this.s > lastEarlyStep) {
      this.leaving = true;
      return;
    }
    this.go("exit", "exit");
    this.queue = null;
  }
  bend(targetRate, now) {
    if (Math.abs(targetRate - this.target) < .004) {
      return;
    }
    for (const voice of this.voices) {
      if (!(voice.end <= now || voice.held)) {
        voice.src.playbackRate.setTargetAtTime(targetRate * voice.rate, now, .05);
        if (targetRate < this.target) {
          voice.end = now + (voice.end - now) * this.target / targetRate;
        }
      }
    }
    this.target = targetRate;
    const delaySeconds = this.track.def.echo.steps * this.track.step / targetRate;
    for (const delay of this.delays) {
      smoothParameter(delay.delayTime, delaySeconds, now, .08);
    }
  }
  stab(gainMultiplier, now) {
    if (!this.started || now < this.back) {
      return;
    }
    const nextMark = this.marks.find(item26 => item26.t >= now + .012);
    const stepTime = nextMark?.t ?? this.t;
    const stabBuffer = this.bank.get(this.track.stabKey(nextMark?.chord ?? this.chord()));
    if (!stabBuffer) {
      return;
    }
    const {
      stab
    } = this.track.def;
    const inDark = this.mode === "dark";
    this.sound(stabBuffer, Math.max(stepTime, now + .005), decibelsToGain(stab.db) * gainMultiplier, inDark ? [this.echoIn, this.verb] : [this.out, this.echoIn, this.verb]);
  }
  point() {}
  finish() {}
  read(audioTime, beatState) {
    const mark = this.marks.findLast(value4 => value4.t <= audioTime);
    if (mark) {
      beatState.bpm = this.tempo;
      beatState.bar = mark.bar;
      beatState.phase = Math.min(.9999, mark.pos + mark.span * Math.min(1, (audioTime - mark.t) / mark.len));
      return true;
    }
    return false;
  }
  nextBarLine() {
    const {
      swing
    } = this.track.def;
    const nominalPairSeconds = this.track.step * 2;
    return this.t + (this.s === 0 ? 0 : (16 - this.s >> 1) * nominalPairSeconds + (this.s & 1 ? nominalPairSeconds * (1 - swing) : 0));
  }
  fadeOut(startTime, fadeSeconds) {
    if (!this.started) {
      this.dead = 0;
      return;
    }
    this.dead = Math.min(this.dead, startTime + fadeSeconds);
    for (const item26 of [this.out.gain, this.verb.gain]) {
      item26.setTargetAtTime(0, startTime, fadeSeconds / 4);
    }
  }
  get over() {
    return this.ctx.currentTime > this.dead + .4;
  }
  dispose() {
    for (const voice of this.voices) {
      voice.src.stop();
      voice.g.disconnect();
    }
    this.needle?.stop();
    for (const item26 of this.feedback) {
      item26.disconnect();
    }
    this.out.disconnect();
    this.verb.disconnect();
  }
}
const licensedTakeoverDelay = 25;
// Convert look-ahead seconds to an absolute deadline for each deck and crossfade when the replacement starts, allowing a procedural deck another 400 ms after its fade deadline before disposal.
class MusicDeckController {
  constructor(audioContext, sampleBank, songPieceCache, songSelector, outputs, playbackHooks) {
    this.ctx = audioContext;
    this.bank = sampleBank;
    this.crate = songPieceCache;
    this.dj = songSelector;
    this.to = outputs;
    this.hooks = playbackHooks;
    songPieceCache.onCut = ({
      song: record,
      piece: value4
    }, second) => {
      const recordEffectJobs = createRecordEffectJobs(record, value4, second);
      if (recordEffectJobs.some(item26 => !sampleBank.has(item26.key))) {
        sampleBank.keep("move", `${record.id}|${value4}`, recordEffectJobs, 50, 10);
      }
    };
  }
  decks = [];
  bendTo = 1;
  coming = [];
  looked = -1;
  get deck() {
    const latestDeck = this.decks[this.decks.length - 1];
    if (latestDeck && latestDeck.dead === 1 / 0) {
      return latestDeck;
    }
    return null;
  }
  get bill() {
    return this.deck?.bill ?? null;
  }
  get playing() {
    return this.deck?.started ?? false;
  }
  get mode() {
    return this.deck?.mode ?? "play";
  }
  get where() {
    if (this.deck?.started) {
      return this.deck.where;
    }
    return "loading";
  }
  get missed() {
    return this.deck?.missed ?? 0;
  }
  get plan() {
    const activeDeck = this.deck;
    if (activeDeck instanceof LicensedMusicDeck && activeDeck.started) {
      return activeDeck.plan;
    }
    return [];
  }
  play(musicSelection, fadeSeconds = .8, delaySeconds = 0, trackOverride = null, formIndex = 0) {
    const now = this.ctx.currentTime;
    const activeDeck = this.deck;
    this.coming = [];
    this.looked = -1;
    if (musicSelection && activeDeck && !trackOverride && samePlaylist(activeDeck.bill, musicSelection) && (musicSelection.house || !activeDeck.started)) {
      if (activeDeck instanceof LicensedMusicDeck) {
        activeDeck.hurry();
      }
      return;
    }
    if (musicSelection && !musicSelection.house) {
      for (const item26 of new Set([...musicSelection.songs, musicSelection.point ?? musicSelection.songs[0]])) {
        if (item26) {
          this.bank.keep("rig", item26.id, getSongAccompaniment(item26).jobs, 55, 5);
        }
      }
    }
    if (musicSelection?.songs.length && activeDeck instanceof LicensedMusicDeck) {
      activeDeck.change(musicSelection, now, now + delaySeconds);
      return;
    }
    for (const deck of this.decks) {
      if (deck.dead === 1 / 0 && (!musicSelection || !deck.started)) {
        deck.fadeOut(now, fadeSeconds);
      }
    }
    if (musicSelection) {
      this.push(musicSelection, now + (activeDeck?.started && !musicSelection.songs.length ? fadeSeconds * .45 : .04) + delaySeconds, trackOverride, formIndex);
    }
  }
  push(musicSelection, startTime, trackOverride = null, formIndex = 0) {
    const {
      ctx: audioContext,
      bank: sampleBank,
      hooks: playbackHooks,
      to: outputs
    } = this;
    const proceduralTrack = trackOverride ?? scoreForCue(musicSelection.id);
    if (musicSelection.songs.length && !trackOverride) {
      this.decks.push(new LicensedMusicDeck(audioContext, sampleBank, this.crate, this.dj, musicSelection, playbackHooks, outputs, startTime));
    } else {
      if (proceduralTrack) {
        preloadScore(sampleBank, proceduralTrack);
        this.decks.push(new ProceduralScoreDeck(audioContext, sampleBank, musicSelection, proceduralTrack, playbackHooks, outputs.dry, outputs.verb, startTime, formIndex));
      }
    }
    this.deck?.bend(this.bendTo, audioContext.currentTime);
  }
  expect(musicSelection) {
    const {
      songs: [firstSong]
    } = musicSelection;
    this.coming = firstSong ? [{
      song: firstSong,
      piece: firstSong.form[this.dj.start(firstSong)]
    }, ...(musicSelection.house ? [] : [{
      song: firstSong,
      piece: firstSong.hooks[0]
    }])] : [];
    this.looked = -1;
    const upcomingTrack = firstSong ? null : scoreForCue(musicSelection.id);
    const currentTrack = this.bill && scoreForCue(this.bill.id);
    if (upcomingTrack) {
      for (const item26 of [upcomingTrack, currentTrack]) {
        if (item26) {
          preloadScore(this.bank, item26, 60);
        }
      }
    }
    this.fetch(this.ctx.currentTime);
  }
  forget() {
    for (const item26 of this.decks.splice(0)) {
      item26.dispose();
    }
  }
  tick(now, lookAheadSeconds) {
    for (const deck of this.decks) {
      deck.tick(now, now + lookAheadSeconds);
    }
    const {
      deck: activeDeck
    } = this;
    if (activeDeck?.started) {
      for (const deck2 of this.decks) {
        if (deck2 !== activeDeck && deck2.dead === 1 / 0) {
          deck2.fadeOut(Math.max(now, activeDeck.starts - .01), activeDeck instanceof LicensedMusicDeck ? .08 : .35);
        }
      }
    }
    for (let index16 = this.decks.length - 1; index16 >= 0; index16--) {
      if (this.decks[index16].over) {
        this.decks[index16].dispose();
        this.decks.splice(index16, 1);
      }
    }
    this.fetch(now);
  }
  fetch(now) {
    const activeDeck = this.deck;
    if (activeDeck instanceof LicensedMusicDeck) {
      const value4 = scoreForCue(activeDeck.bill.id);
      if (this.crate.shut) {
        return;
      }
      if (value4 && (activeDeck.stuck || activeDeck.doubts)) {
        preloadScore(this.bank, value4);
      }
      if (activeDeck.stuck) {
        if (activeDeck.started) {
          activeDeck.giveUp();
        } else {
          activeDeck.fadeOut(now, 0);
        }
        this.push(activeDeck.bill, now + .05, value4);
        return;
      }
    } else if (activeDeck?.bill.songs.length) {
      const {
        bill
      } = activeDeck;
      const [songs] = bill.songs;
      const enabled2 = !!this.crate.get(songs, songs.form[this.dj.start(songs)]);
      if (enabled2 && !activeDeck.started) {
        this.decks.pop().dispose();
        const {
          deck
        } = this;
        if (deck instanceof LicensedMusicDeck) {
          deck.change(bill, now, now + .05);
        } else {
          this.push(bill, now + .05);
        }
        return;
      }
      if (enabled2 && activeDeck.mode === "play" && (bill.house || now - activeDeck.starts > licensedTakeoverDelay)) {
        this.push(bill, activeDeck.nextBarLine());
        return;
      }
    }
    if (this.looked >= 0 && now - this.looked < .25) {
      return;
    }
    this.looked = now;
    const [firstSong] = activeDeck?.bill.songs ?? [];
    this.crate.want(activeDeck instanceof LicensedMusicDeck ? activeDeck.needs(this.coming) : firstSong ? [{
      song: firstSong,
      piece: firstSong.form[this.dj.start(firstSong)]
    }, ...this.coming] : this.coming);
  }
  set energy(energy) {
    if (this.deck) {
      this.deck.energy = energy;
    }
  }
  set near(nearGamePoint) {
    const activeDeck = this.deck;
    if (activeDeck instanceof LicensedMusicDeck) {
      activeDeck.near = nearGamePoint;
    }
  }
  bend(targetRate, now) {
    this.bendTo = targetRate;
    for (const deck of this.decks) {
      deck.bend(targetRate, now);
    }
  }
  dark(now, skipToHard = false) {
    this.deck?.dark(now, skipToHard);
  }
  light(now) {
    this.deck?.light(now);
  }
  again(now) {
    const activeDeck = this.deck;
    return activeDeck instanceof LicensedMusicDeck && activeDeck.again(now);
  }
  stab(gainMultiplier, now) {
    this.deck?.stab(gainMultiplier, now);
  }
  point(now) {
    this.deck?.point(now);
  }
  finish(now) {
    this.deck?.finish(now);
  }
  drop(now, brakeVoices = false) {
    return this.deck?.drop(now, brakeVoices) ?? 0;
  }
  nextBarLine() {
    if (this.deck?.started) {
      return this.deck.nextBarLine();
    }
    return this.ctx.currentTime;
  }
  read(audioTime, beatState) {
    return this.deck?.read(audioTime, beatState) ?? false;
  }
}
const samePlaylist = (current, next) => current.id === next.id && current.songs.length === next.songs.length && current.songs.every((item, index) => item === next.songs[index]);
function preloadScore(bank, track, priority = 90) {
  const {
    ready
  } = track.sections.get(track.form[0]);
  bank.keep("intro", track.def.id, track.jobs.slice(0, ready), priority, 2);
  bank.keep("tune", track.def.id, track.jobs.slice(ready), priority - 45, 2);
}

export { MusicDeckController, preloadScore, scoreForCue }
