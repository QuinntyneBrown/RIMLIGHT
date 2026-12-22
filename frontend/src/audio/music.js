// Track queue, catalog, music selection and playback. See issues 084.

import { createLowPass, scratchRestSeconds, spinDownFadeSeconds, spinDownReleaseSeconds, spinDownTimeConstant } from './parameters.js'
import { decibelsToGain } from './synthesis.js'
import { getPieceDurationSeconds } from './pieces.js'
import { accompanimentLengths, getSongAccompaniment, recordEffectKeys, rewindDuration } from './accompaniment.js'
import { isHookAtPosition, pieceAgeLimit } from './playlist.js'

const clockWindowSeconds = .1;
const renderQuantumFrames = 128;
// Map audio context time to playback position and back in seconds by integrating rate changes over 128-frame blocks for a ramp of about 100 ms.
let MusicPlaybackClock = class {
  constructor(sampleRate) {
    this.rate = sampleRate;
    this.block = renderQuantumFrames / sampleRate;
    this.n = Math.round(clockWindowSeconds / this.block);
  }
  legs = [{
    t: 0,
    p: 0,
    r: 1,
    to: 1
  }];
  block;
  n;
  start(contextTime) {
    const {
      to: targetRate
    } = this.last;
    this.legs = [{
      t: contextTime,
      p: 0,
      r: targetRate,
      to: targetRate
    }];
  }
  get last() {
    return this.legs[this.legs.length - 1];
  }
  get target() {
    return this.last.to;
  }
  get calm() {
    const lastSegment = this.last;
    if (lastSegment.r === lastSegment.to) {
      return lastSegment.t;
    }
    return lastSegment.t + this.n * this.block;
  }
  floor(contextTime) {
    return Math.floor(contextTime * this.rate / renderQuantumFrames + 1e-6) * this.block;
  }
  ceil(contextTime) {
    return Math.ceil(contextTime * this.rate / renderQuantumFrames - 1e-6) * this.block;
  }
  leg(contextTime) {
    for (let index16 = this.legs.length - 1; index16 > 0; index16--) {
      if (this.legs[index16].t <= contextTime + 1e-9) {
        return this.legs[index16];
      }
    }
    return this.legs[0];
  }
  blocks(segment, contextTime) {
    return Math.max(0, Math.floor((contextTime - segment.t) / this.block + 1e-6));
  }
  pace(segment, elapsedBlocks) {
    return segment.r + (segment.to - segment.r) * Math.min(1, elapsedBlocks / this.n);
  }
  speed(contextTime) {
    const segment = this.leg(contextTime);
    return this.pace(segment, this.blocks(segment, contextTime));
  }
  at(contextTime) {
    return this.along(this.leg(contextTime), contextTime);
  }
  along(segment, contextTime) {
    const elapsedBlocks = this.blocks(segment, contextTime);
    const rampBlocks = Math.min(elapsedBlocks, this.n);
    return segment.p + this.block * (rampBlocks * segment.r + (segment.to - segment.r) * rampBlocks * (rampBlocks - 1) / 2 / this.n) + (contextTime - segment.t - rampBlocks * this.block) * this.pace(segment, elapsedBlocks);
  }
  when(positionSeconds) {
    let segment = this.legs[0];
    for (const leg of this.legs) {
      if (leg.p <= positionSeconds) {
        segment = leg;
      }
    }
    let contextTime = segment.t + (positionSeconds - segment.p) / (positionSeconds < segment.p ? segment.r : segment.to);
    if (segment.r !== segment.to && positionSeconds > segment.p) {
      for (let index16 = 0; index16 < 30; index16++) {
        const value4 = positionSeconds - this.along(segment, contextTime);
        if (Math.abs(value4) < 1e-9) {
          break;
        }
        contextTime = Math.max(segment.t, contextTime + value4 / this.speed(contextTime));
      }
    }
    return contextTime;
  }
  bend(targetRate, contextTime) {
    contextTime = Math.max(this.ceil(contextTime), this.last.t);
    const segment = {
      t: contextTime,
      p: this.at(contextTime),
      r: this.speed(contextTime),
      to: targetRate
    };
    for (this.last.t >= contextTime - 1e-9 && this.legs.pop(), this.legs.push(segment); this.legs.length > 1 && this.legs[1].t < contextTime - 2;) {
      this.legs.shift();
    }
    return contextTime;
  }
  steer(playbackRateParam, contextTime) {
    const blockTime = this.ceil(contextTime);
    const {
      calm: rampEndTime,
      target: targetRate
    } = this;
    playbackRateParam.cancelScheduledValues(blockTime);
    playbackRateParam.linearRampToValueAtTime(this.speed(blockTime), blockTime);
    if (rampEndTime > blockTime) {
      playbackRateParam.linearRampToValueAtTime(targetRate, rampEndTime);
    }
  }
};
const planningHorizonSeconds = 3.5;
const piecePreRollSeconds = .008;
const fadeInSeconds = .0015;
const seamPreRollSeconds = .024;
const requestPatienceSeconds = 1.5;
const downloadGraceSeconds = 6;
const maximumWaitStepSeconds = .1;
const requestDoubtSeconds = .5;
const deckChangeLeadSeconds = .25;
const rateChangeLeadSeconds = .02;
const highEnergyThreshold = .6;
const energyResponseSeconds = 6;
const riseLeadSeconds = 4.9;
const riseLeadBeats = 4;
const wallCutoffsHz = [150, 1900];
const backgroundLevelsDb = [-13, -1];
const hardSegmentBoostDb = 3;
const bassBoostDb = 3;
const bassShelfHz = 70;
const boostBars = 4;
const thinFilterHz = 180;
const resonanceDb = [-5.33, 2.32];
const maxBarWaitSeconds = 1.7;
const staleHookSeconds = 45;
const endGuardSeconds = 8;
const courtIntroSeconds = 25;
const minimumRestSeconds = 30;
const dropSlamLevelsDb = [-17, -14];
const slamLevelsDb = [-8, -2];
const scratchCooldownSeconds = 20;
const resultsLeadSeconds = 50;
const resultsDelaySeconds = 2.4;
// Schedule decoded pieces ahead of playback, report a changed song only when the current segment has a cut and skip pending requests as soon as the deck is marked for fade-out.
class LicensedMusicDeck {
  constructor(context, soundBank, pieceCache, selector, playlist, callbacks, outputs, requestedTime) {
    this.ctx = context;
    this.bank = soundBank;
    this.crate = pieceCache;
    this.dj = selector;
    this.bill = playlist;
    this.hooks = callbacks;
    this.to = outputs;
    const createGain = (value4 = 1) => {
      const gain = context.createGain();
      gain.gain.value = value4;
      return gain;
    };
    this.tape = new MusicPlaybackClock(context.sampleRate);
    this.out = createGain();
    this.out.connect(outputs.record);
    this.wall = createLowPass(context, wallCutoffsHz[0]);
    this.wall2 = createLowPass(context, wallCutoffsHz[0]);
    this.behind = createGain(decibelsToGain(backgroundLevelsDb[0]));
    this.wall.connect(this.wall2).connect(this.behind).connect(this.out);
    this.behind.connect(createGain(.35)).connect(outputs.verb);
    const createFilter = (type, value4, value5 = 0) => {
      const event = context.createBiquadFilter();
      event.type = type;
      event.frequency.value = value4;
      event.Q.value = value5;
      event.gain.automationRate = "k-rate";
      return event;
    };
    this.deep = createFilter("lowshelf", bassShelfHz);
    this.deep.connect(this.out);
    this.thin = createFilter("highpass", thinFilterHz, resonanceDb[0]);
    this.thin.connect(createFilter("highpass", thinFilterHz, resonanceDb[1])).connect(this.out);
    this.wish = this.wishFor(requestedTime);
  }
  dead = 1 / 0;
  started = false;
  starts = 1 / 0;
  energy = .2;
  missed = 0;
  near = false;
  stuck = false;
  heard = null;
  out;
  wall;
  wall2;
  behind;
  deep;
  thin;
  tape;
  line = [];
  voices = [];
  extras = [];
  wish;
  silent = false;
  fixed = null;
  mood = .3;
  seen = 0;
  told = 0;
  hooked = 0;
  began = 0;
  opened = 0;
  ones = new Map();
  home = -1;
  rested = 0;
  black = false;
  calms = 1 / 0;
  scratched = -99;
  strokes = new Map();
  sirens = 0;
  bent = false;
  wishFor(requestedTime) {
    const song = this.bill.songs[0];
    return {
      song,
      pos: this.dj.start(song),
      at: requestedTime,
      waited: 0,
      patience: requestPatienceSeconds
    };
  }
  get last() {
    return this.line[this.line.length - 1];
  }
  under(positionSeconds) {
    for (let index16 = this.line.length - 1; index16 > 0; index16--) {
      if (this.line[index16].p <= positionSeconds + 1e-6) {
        return this.line[index16];
      }
    }
    return this.line[0];
  }
  beat(positionSeconds, beatCount = 1) {
    const segment = this.under(positionSeconds);
    const intervalSeconds = beatCount * 60 / segment.song.bpm;
    const pieceStartPosition = segment.p - segment.from;
    const beatPosition = pieceStartPosition + Math.ceil((positionSeconds - pieceStartPosition) / intervalSeconds - 1e-6) * intervalSeconds;
    const nextSegment = this.line[this.line.indexOf(segment) + 1];
    if (nextSegment && nextSegment.p < beatPosition) {
      return nextSegment.p;
    }
    return beatPosition;
  }
  bars(segment, positionSeconds) {
    return (positionSeconds - segment.p + segment.from) * segment.song.bpm / 240;
  }
  push(segmentOptions) {
    const offsetSeconds = segmentOptions.from ?? 0;
    const previous = this.line.length ? this.last : null;
    const segment = {
      from: offsetSeconds,
      long: getPieceDurationSeconds(segmentOptions.song, segmentOptions.song.form[segmentOptions.pos]) - offsetSeconds,
      bar: previous ? previous.bar + Math.ceil(this.bars(previous, segmentOptions.p) - 1e-6) - Math.floor(offsetSeconds * segmentOptions.song.bpm / 240 + 1e-6) : 0,
      mode: "play",
      lean: false,
      seam: false,
      gap: 0,
      voice: null,
      fade: 0,
      ...segmentOptions
    };
    this.line.push(segment);
    this.enter(segment);
    return segment;
  }
  hush(startPosition, endPosition) {
    const {
      song,
      pos: formPosition,
      from: offsetSeconds,
      bar,
      mode,
      p: previousStartPosition
    } = this.last;
    this.push({
      song,
      pos: formPosition,
      cut: null,
      p: startPosition,
      from: offsetSeconds + startPosition - previousStartPosition,
      long: endPosition - startPosition,
      bar,
      mode: mode === "dark" ? "play" : mode
    });
  }
  clear(fromPosition) {
    for (; this.line.length > 1 && this.last.p >= fromPosition - 1e-6;) {
      this.leave(this.line.pop());
    }
    this.last.long = Math.max(0, fromPosition - this.last.p);
    for (let index16 = this.extras.length - 1; index16 >= 0; index16--) {
      const extra = this.extras[index16];
      if (extra.at > this.ctx.currentTime && extra.p >= fromPosition - 1e-6) {
        this.lift(extra);
        this.extras.splice(index16, 1);
      }
    }
    this.told = Math.min(this.told, fromPosition);
  }
  enter(segment) {
    const {
      cut,
      song
    } = segment;
    const {
      ctx: context,
      tape: clock
    } = this;
    const now = context.currentTime;
    const sampleRate = context.sampleRate;
    if (!cut || segment.p + segment.long < clock.at(now)) {
      return;
    }
    const prerollSeconds = segment.seam ? seamPreRollSeconds : piecePreRollSeconds;
    const boundaryTime = clock.when(segment.p);
    const gainNode = context.createGain();
    const source = context.createBufferSource();
    const level = decibelsToGain(song.gain + (segment.mode === "hard" ? hardSegmentBoostDb : 0));
    let startTime = clock.when(segment.p - prerollSeconds);
    let offsetSeconds = segment.from - prerollSeconds;
    if (startTime < now + .004) {
      offsetSeconds += clock.at(now + .004) - (segment.p - prerollSeconds);
      startTime = now + .004;
    }
    startTime = Math.round(startTime * sampleRate) / sampleRate;
    source.buffer = cut.buffer;
    source.playbackRate.value = clock.speed(startTime);
    if (clock.calm > startTime) {
      clock.steer(source.playbackRate, startTime);
    }
    source.connect(gainNode).connect(segment.mode === "dark" ? this.wall : segment.mode === "hard" ? this.deep : segment.lean ? this.thin : this.out);
    const fadeInTime = segment.seam ? Math.max(startTime, boundaryTime - .016) : startTime;
    gainNode.gain.setValueAtTime(0, startTime);
    if (fadeInTime > startTime) {
      gainNode.gain.setValueAtTime(0, fadeInTime);
    }
    gainNode.gain.linearRampToValueAtTime(level, fadeInTime + (segment.seam ? .01 : fadeInSeconds));
    source.start(startTime, cut.first / cut.buffer.sampleRate + offsetSeconds);
    this.voices.push(segment.voice = {
      src: source,
      g: gainNode,
      level,
      at: startTime,
      end: 1 / 0
    });
    if (segment.mode === "dark") {
      this.rise(segment, Math.max(now, boundaryTime));
    }
    this.close(segment);
  }
  close(segment) {
    const previousVoice = this.line[this.line.indexOf(segment) - 1]?.voice;
    if (!previousVoice || previousVoice.end < 1 / 0) {
      return;
    }
    const boundaryTime = this.tape.when(segment.p);
    const fadeStartTime = Math.max(this.ctx.currentTime + .002, segment.gap ? boundaryTime - segment.gap : segment.seam ? boundaryTime - .016 : boundaryTime - piecePreRollSeconds);
    const fadeEndTime = fadeStartTime + (segment.seam ? .01 : .003);
    previousVoice.g.gain.setValueAtTime(previousVoice.level, fadeStartTime);
    previousVoice.g.gain.linearRampToValueAtTime(0, fadeEndTime);
    previousVoice.end = fadeEndTime + .01;
    segment.fade = fadeStartTime;
  }
  reopen(segment) {
    const previousVoice = this.line[this.line.indexOf(segment) - 1]?.voice ?? (this.line.includes(segment) ? null : this.last.voice);
    if (!(!previousVoice || segment.fade <= this.ctx.currentTime)) {
      previousVoice.g.gain.cancelScheduledValues(segment.fade - 1e-4);
      previousVoice.end = 1 / 0;
    }
  }
  leave(segment) {
    this.reopen(segment);
    const voice = segment.voice;
    const now = this.ctx.currentTime;
    segment.voice = null;
    if (voice) {
      if (voice.at > now + .003) {
        this.kill(voice);
      } else {
        this.let(voice, now, .002);
      }
    }
  }
  let(voice, startTime, timeConstantSeconds, releaseSeconds = timeConstantSeconds * 8) {
    voice.g.gain.cancelScheduledValues(startTime);
    voice.g.gain.setTargetAtTime(0, startTime, timeConstantSeconds);
    voice.level = 0;
    voice.end = startTime + releaseSeconds;
  }
  kill(voice) {
    voice.src.stop();
    voice.g.disconnect();
    const voiceIndex = this.voices.indexOf(voice);
    if (voiceIndex >= 0) {
      this.voices.splice(voiceIndex, 1);
    }
  }
  rise(segment, startTime) {
    const endTime = this.tape.when(segment.p + segment.long);
    const progress = Math.min(1, Math.max(0, (this.tape.at(startTime) - segment.p) / segment.long));
    const scheduleRamp = (first, [value4, value5]) => {
      first.cancelScheduledValues(startTime);
      first.setValueAtTime(value4 * Math.pow(value5 / value4, progress), startTime);
      if (endTime > startTime) {
        first.exponentialRampToValueAtTime(value5, endTime);
      }
    };
    scheduleRamp(this.wall.frequency, wallCutoffsHz);
    scheduleRamp(this.wall2.frequency, wallCutoffsHz);
    scheduleRamp(this.behind.gain, backgroundLevelsDb.map(decibelsToGain));
  }
  stop(stopTime, spinDown = false) {
    this.clear(this.tape.at(stopTime));
    for (const voice of this.voices) {
      if (voice.level) {
        this.let(voice, stopTime, spinDown ? spinDownFadeSeconds : .004, spinDown ? spinDownReleaseSeconds : .04);
        if (spinDown) {
          voice.src.playbackRate.cancelScheduledValues(stopTime);
          voice.src.playbackRate.setTargetAtTime(.03, stopTime, spinDownTimeConstant);
          voice.g.gain.setTargetAtTime(0, stopTime + spinDownReleaseSeconds - .05, .006);
        }
      }
    }
    for (const item26 of this.line) {
      item26.voice = null;
    }
    for (const extra of this.extras) {
      extra.g.gain.setTargetAtTime(0, stopTime, .006);
    }
  }
  add(bufferKey, positionSeconds, gainDb, leadSeconds = 0) {
    if (!this.bank.has(bufferKey)) {
      return false;
    }
    const effect = {
      key: bufferKey,
      p: positionSeconds,
      early: leadSeconds,
      level: decibelsToGain(gainDb),
      at: 0,
      src: null,
      g: this.ctx.createGain()
    };
    effect.g.gain.value = effect.level;
    effect.g.connect(this.to.dry);
    effect.g.connect(this.to.verb);
    this.extras.push(effect);
    this.lay(effect);
    return true;
  }
  lay(effect) {
    const sampleRate = this.ctx.sampleRate;
    const source = effect.src = this.ctx.createBufferSource();
    effect.at = Math.ceil(Math.max(this.ctx.currentTime, this.tape.when(effect.p) - effect.early) * sampleRate - 1e-4) / sampleRate;
    source.buffer = this.bank.get(effect.key);
    source.connect(effect.g);
    source.start(effect.at);
  }
  lift(effect) {
    effect.src?.stop();
    effect.src?.disconnect();
    effect.src = null;
  }
  slam(song, positionSeconds) {
    getSongAccompaniment(song).slam.forEach((item26, index16) => this.add(item26, positionSeconds, dropSlamLevelsDb[index16]));
  }
  fall(song, positionSeconds) {
    const {
      slam: slamKeys,
      shout: shoutKeys,
      siren: sirenKey
    } = getSongAccompaniment(song);
    const barSeconds = 240 / song.bpm;
    const {
      gain: bassGain
    } = this.deep;
    const startTime = this.tape.when(positionSeconds);
    const boostEndTime = startTime + boostBars * barSeconds;
    slamKeys.forEach((item26, index16) => this.add(item26, positionSeconds, slamLevelsDb[index16]));
    this.add(shoutKeys[Math.floor(Math.random() * shoutKeys.length)], positionSeconds + barSeconds / 2, -8);
    if (!this.sirens) {
      this.sirens += +this.add(sirenKey, positionSeconds, -17, -barSeconds);
    }
    bassGain.cancelScheduledValues(this.ctx.currentTime);
    bassGain.setValueAtTime(bassBoostDb, Math.max(this.ctx.currentTime, startTime - piecePreRollSeconds));
    bassGain.setValueAtTime(bassBoostDb, boostEndTime);
    bassGain.linearRampToValueAtTime(0, boostEndTime + barSeconds / 4);
  }
  hand(song, positionSeconds, effectType, gainDb) {
    const leadSeconds = effectType === "rewind" ? rewindDuration : (effectType === "long" ? 4 : 2) * getSongAccompaniment(song).step;
    const keys = recordEffectKeys(song, effectType);
    const previousIndex = this.strokes.get(effectType) ?? -1;
    if (this.tape.when(positionSeconds) - leadSeconds < this.ctx.currentTime + .01) {
      return 0;
    }
    const playedIndex = keys.map((item26, index16) => (previousIndex + 1 + index16) % keys.length).find(item26 => this.add(keys[item26], positionSeconds, gainDb, leadSeconds));
    if (playedIndex === undefined) {
      return 0;
    }
    this.strokes.set(effectType, playedIndex);
    this.scratched = this.ctx.currentTime;
    return leadSeconds;
  }
  ago(song, pieceIndex, positionSeconds) {
    const pieceKey = describeSongPiece(song, pieceIndex);
    const lastOccurrence = this.line.findLast(value4 => value4.p < positionSeconds - 1e-6 && startsWithCut(value4) && describeSongPiece(value4.song, value4.song.form[value4.pos]) === pieceKey);
    return positionSeconds - (lastOccurrence?.p ?? this.ones.get(pieceKey) ?? -1 / 0);
  }
  best(song, positionSeconds, secondsSinceHook = 1 / 0) {
    return this.hook(song, this.dj.slams(song, secondsSinceHook, value4 => this.ago(song, value4, positionSeconds)));
  }
  away(positionSeconds) {
    const lastHook = this.line.findLast(value4 => value4.cut && value4.p < positionSeconds && isHookAtPosition(value4.song, value4.pos));
    if (lastHook) {
      return Math.max(0, positionSeconds - lastHook.p - lastHook.long);
    }
    return positionSeconds - this.hooked;
  }
  hook(song, preferredPieces = song.hooks) {
    const lastFormPosition = this.line.length && this.last.song === song ? this.last.pos : -1;
    for (const preferredPiece of preferredPieces) {
      const cut = this.crate.get(song, preferredPiece);
      if (cut) {
        return {
          pos: this.dj.place(song, preferredPiece, Math.max(0, lastFormPosition)),
          cut
        };
      }
    }
    for (let pos = 0; pos < song.form.length; pos++) {
      const cut2 = this.crate.get(song, song.form[pos]);
      if (cut2) {
        return {
          pos,
          cut: cut2
        };
      }
    }
    const previousCut = lastFormPosition >= 0 ? [...this.line].reverse().find(item26 => item26.cut && item26.pos === lastFormPosition)?.cut : null;
    if (previousCut) {
      return {
        pos: lastFormPosition,
        cut: previousCut
      };
    }
    return null;
  }
  turn(positionSeconds, secondsSinceHook, bypassRotationThreshold = false) {
    const {
      other: nextSong,
      last: lastSegment,
      view: playback
    } = this;
    if (!nextSong || !(this.fixed || bypassRotationThreshold || this.dj.enough({
      ...playback,
      played: playback.played - (lastSegment.p + lastSegment.long - positionSeconds)
    }))) {
      return null;
    }
    const candidate = this.best(nextSong, positionSeconds, secondsSinceHook);
    if (candidate && nextSong.hooks.includes(nextSong.form[candidate.pos])) {
      return {
        song: nextSong,
        ...candidate
      };
    }
    return null;
  }
  get other() {
    if (this.fixed) {
      if (this.last.song === this.fixed) {
        return null;
      }
      return this.fixed;
    }
    const {
      songs
    } = this.bill;
    const currentIndex = songs.indexOf(this.last.song);
    if (songs.length > 1) {
      return songs[(currentIndex + 1) % songs.length];
    }
    return null;
  }
  get view() {
    const {
      last: lastSegment,
      line: segments
    } = this;
    const endPosition = lastSegment.p + lastSegment.long;
    const lastDifferentSongSegment = segments.findLast(value4 => value4.song !== lastSegment.song);
    return {
      song: lastSegment.song,
      pos: lastSegment.pos,
      since: this.away(endPosition),
      played: endPosition - (lastDifferentSongSegment ? lastDifferentSongSegment.p + lastDifferentSongSegment.long : this.began),
      live: !this.bill.house,
      other: !!this.other
    };
  }
  extend() {
    const {
      last: lastSegment
    } = this;
    const {
      song,
      pos: formPosition
    } = lastSegment;
    const endPosition = lastSegment.p + lastSegment.long;
    const playback = this.view;
    const highEnergy = this.mood > highEnergyThreshold;
    const mode = lastSegment.mode === "hard" && this.black ? "hard" : "play";
    const tryPosition = pos => {
      if (pos === null) {
        return this.swap(endPosition);
      }
      const value4 = song.form[pos];
      const cut = this.crate.get(song, value4);
      if (cut) {
        this.push({
          song,
          pos,
          cut,
          p: endPosition,
          mode,
          lean: playback.live && !highEnergy && mode === "play" && !!song.pieces[value4].lean && song.pieces[song.form[formPosition]].kind !== "break",
          seam: this.neighbours(lastSegment, pos)
        });
      }
      return !!cut;
    };
    if (!(this.fixed && song !== this.fixed && tryPosition(null) || tryPosition(this.dj.follow(playback, highEnergy)) || tryPosition(this.dj.follow(playback, !highEnergy)) || tryPosition((formPosition + 1) % song.form.length))) {
      this.missed++;
      this.push({
        song,
        pos: formPosition,
        cut: lastSegment.cut,
        p: endPosition,
        mode
      });
    }
  }
  neighbours(segment, nextFormPosition) {
    const {
      pieces,
      form
    } = segment.song;
    return Math.abs(pieces[form[segment.pos]].at + segment.from + segment.long - pieces[form[nextFormPosition]].at) < .002;
  }
  swap(positionSeconds) {
    const nextSong = this.other;
    const entryPosition = nextSong ? this.dj.start(nextSong, this.view.since) : 0;
    const nextCut = nextSong && this.crate.get(nextSong, nextSong.form[entryPosition]);
    const {
      song: previousSong
    } = this.last;
    if (!nextSong || !nextCut) {
      return false;
    }
    this.dj.leave(previousSong, this.last.pos);
    const gapSeconds = Math.random() < .5 ? this.hand(previousSong, positionSeconds, "rewind", -7) || this.hand(nextSong, positionSeconds, "long", -8) : this.hand(nextSong, positionSeconds, "long", -8) || this.hand(previousSong, positionSeconds, "rewind", -7);
    this.push({
      song: nextSong,
      pos: entryPosition,
      cut: nextCut,
      p: positionSeconds,
      gap: gapSeconds
    });
    return true;
  }
  grant(request, now, scheduleUntil, elapsedSeconds) {
    const {
      song,
      at: requestedTime,
      pos: formPosition
    } = request;
    const pieceIndex = song.form[formPosition];
    const markedLost = this.crate.lost(song, pieceIndex);
    const requestedCut = this.crate.get(song, pieceIndex);
    const availableEntry = requestedCut ? {
      pos: formPosition,
      cut: requestedCut
    } : markedLost ? this.hook(song) : null;
    if (!availableEntry && this.crate.shut) {
      request.waited = 0;
      return;
    }
    if (now >= requestedTime) {
      request.waited += Math.min(elapsedSeconds, maximumWaitStepSeconds);
    }
    if (!availableEntry) {
      this.stuck = markedLost ? now >= requestedTime : request.waited > request.patience + (this.crate.came(song, pieceIndex) ? downloadGraceSeconds : 0);
      return;
    }
    if (this.started) {
      const value4 = !this.silent && now - this.scratched > scratchCooldownSeconds && this.last.song !== song ? 2 * getSongAccompaniment(song).step + .05 : 0;
      const value5 = this.tape.at(Math.max(now + (this.silent ? .06 : deckChangeLeadSeconds) + value4, requestedTime));
      const value6 = this.silent ? value5 : this.beat(value5);
      this.dj.leave(this.last.song, this.under(value6).pos);
      this.clear(value6);
      this.push({
        song,
        ...availableEntry,
        p: value6,
        gap: value4 ? this.hand(song, value6, "short", -10) : 0
      });
    } else {
      if (scheduleUntil < requestedTime) {
        return;
      }
      this.started = true;
      this.tape.start(this.starts = Math.ceil(Math.max(now + .05, requestedTime) * this.ctx.sampleRate) / this.ctx.sampleRate);
      this.push({
        song,
        ...availableEntry,
        p: 0
      });
    }
    this.rested = this.bill.house ? 0 : this.tape.when(this.last.p) + courtIntroSeconds;
    this.wish = null;
    this.silent = this.stuck = false;
  }
  change(playlist, now, requestedTime) {
    this.bill = playlist;
    this.near = this.stuck = false;
    this.fixed = null;
    this.black = false;
    this.calms = 1 / 0;
    this.sirens = this.rested = 0;
    const [firstSong] = playlist.songs;
    const keepPlaying = playlist.house && this.started && !this.silent && this.mode === "play" && this.last.song === firstSong && this.under(this.tape.at(now)).song === firstSong;
    this.wish = keepPlaying ? null : this.wishFor(requestedTime);
  }
  get doubts() {
    const {
      wish: request
    } = this;
    return !!request && request.waited > requestDoubtSeconds && !this.crate.came(request.song, request.song.form[request.pos]);
  }
  giveUp() {
    this.wish = null;
    this.stuck = false;
  }
  hurry() {
    const {
      wish: request
    } = this;
    if (request) {
      request.patience = Math.min(request.patience, request.waited + requestPatienceSeconds);
    }
  }
  needs(preloadRequests) {
    const requests = [];
    const requestPosition = (song3, second) => {
      requests.push({
        song: song3,
        piece: song3.form[second]
      });
    };
    const requestHooks = song3 => {
      for (const piece of [song3.hooks[0], this.dj.slams(song3, 1 / 0, value4 => this.started ? this.ago(song3, value4, this.last.p) : 1 / 0)[0]]) {
        requests.push({
          song: song3,
          piece
        });
      }
    };
    const {
      wish: pending
    } = this;
    if (pending) {
      requestPosition(pending.song, pending.pos);
    }
    if (!this.started) {
      if (!this.bill.house) {
        requestHooks(pending.song);
      }
      return [...requests, ...preloadRequests];
    }
    const positionSeconds = this.tape.at(this.ctx.currentTime);
    for (const item26 of this.line) {
      if (item26.cut && item26.p + item26.long > positionSeconds) {
        requestPosition(item26.song, item26.pos);
      }
    }
    if (this.silent) {
      return [...requests, ...preloadRequests];
    }
    const {
      song
    } = this.last;
    const playback = this.view;
    const possiblePositions = [this.dj.follow(playback, this.mood > highEnergyThreshold), this.dj.follow(playback, this.mood <= highEnergyThreshold)];
    const {
      other: nextSong
    } = this;
    for (const possiblePosition of possiblePositions) {
      if (possiblePosition !== null) {
        requestPosition(song, possiblePosition);
      }
    }
    if (nextSong && possiblePositions.includes(null)) {
      requestPosition(nextSong, this.dj.start(nextSong, playback.since));
    }
    requests.push(...preloadRequests);
    if (this.bill.house) {
      return requests;
    }
    requestHooks(song);
    const {
      point: gamePointSong
    } = this.bill;
    if (this.near && gamePointSong && gamePointSong !== song) {
      requestHooks(gamePointSong);
    }
    if (this.fixed) {
      for (const song2 of this.dj.bill("results").songs) {
        requestPosition(song2, this.dj.start(song2));
      }
    }
    if (nextSong && this.dj.left(playback) < resultsLeadSeconds) {
      for (const item27 of [0, 1 / 0]) {
        requestPosition(nextSong, this.dj.start(nextSong, item27));
      }
    }
    if (nextSong) {
      requestHooks(nextSong);
    }
    return requests;
  }
  get mode() {
    if (this.started) {
      return this.under(this.tape.at(this.ctx.currentTime)).mode;
    }
    return "play";
  }
  get where() {
    const positionSeconds = this.tape.at(this.ctx.currentTime);
    const segment = this.under(positionSeconds);
    const pieceIndex = segment.song.form[segment.pos];
    return `${segment.song.id} ${segment.cut ? `${segment.song.pieces[pieceIndex].kind}${pieceIndex}` : "silence"}:${Math.floor(this.bars(segment, positionSeconds) + 1e-6) + 1}`;
  }
  get plan() {
    return this.line.map(item26 => ({
      at: this.tape.when(item26.p),
      p: item26.p,
      song: item26.song.id,
      piece: item26.cut ? item26.song.form[item26.pos] : -1,
      from: item26.from,
      mode: item26.mode,
      lean: item26.lean,
      seam: item26.seam,
      gap: item26.gap
    }));
  }
  tick(now, scheduleUntil) {
    const elapsedSeconds = Math.min(1, Math.max(0, now - this.seen));
    this.seen = now;
    this.mood += (this.energy - this.mood) * (1 - Math.exp(-elapsedSeconds / energyResponseSeconds));
    if (this.dead < 1 / 0 || (this.wish && this.grant(this.wish, now, scheduleUntil, elapsedSeconds), !this.started)) {
      return;
    }
    if (now > this.calms) {
      this.light(now);
    }
    for (const item26 of [...this.voices]) {
      if (item26.end < now) {
        this.kill(item26);
      }
    }
    for (let index16 = this.extras.length - 1; index16 >= 0; index16--) {
      const extra = this.extras[index16];
      if (extra.at + (extra.src?.buffer?.duration ?? 0) < now) {
        extra.g.disconnect();
        this.extras.splice(index16, 1);
      }
    }
    for (; this.line.length > 1 && this.line[1].p < this.tape.at(now) - 1.5;) {
      const value4 = this.line.shift();
      const value5 = value4.p + value4.long;
      if (startsWithCut(value4)) {
        this.ones.set(describeSongPiece(value4.song, value4.song.form[value4.pos]), value4.p);
      }
      if (value4.cut && isHookAtPosition(value4.song, value4.pos)) {
        this.hooked = value5;
        if (startsWithCut(value4)) {
          this.opened = value4.p;
        }
      }
      if (value4.song !== this.line[0].song) {
        this.began = value5;
      }
    }
    if (!this.silent) {
      for (const index17 = this.tape.at(Math.max(scheduleUntil, now + planningHorizonSeconds)); this.last.p + this.last.long < index17;) {
        this.extend();
      }
    }
    this.reseat(now);
    this.nod(now, scheduleUntil);
    const {
      song: currentSong,
      cut: currentCut
    } = this.under(this.tape.at(now));
    if (currentCut && currentSong !== this.heard) {
      this.hooks.onRecord(this.heard = currentSong);
    }
    if (this.home > 0 && this.mode === "dark") {
      const value6 = this.tape.when(this.home);
      if (value6 > now + .15) {
        this.hooks.onDrop(value6);
      }
    }
  }
  nod(now, scheduleUntil) {
    const endPosition = this.tape.at(scheduleUntil);
    for (const [item26, item27] of this.line.entries()) {
      if (!item27.cut) {
        continue;
      }
      const ratio = 60 / item27.song.bpm;
      const value4 = item27.p - item27.from;
      const value5 = Math.min(endPosition, this.line[item26 + 1]?.p ?? 1 / 0) - 1e-6;
      for (let index16 = Math.ceil((Math.max(this.told, item27.p) - value4) / ratio - 1e-6); value4 + index16 * ratio < value5; index16++) {
        const value6 = this.tape.when(value4 + index16 * ratio);
        if (value6 > now - .02 && !this.silent) {
          this.hooks.onBeat(value6, index16 & 3, item27.mode);
        }
      }
    }
    this.told = Math.max(this.told, endPosition);
  }
  reseat(now) {
    if (!this.bent || this.tape.target !== 1 || now < this.tape.calm + .3) {
      return;
    }
    const splicePosition = this.tape.at(now + .1);
    const segment = this.under(splicePosition);
    const segmentIndex = this.line.indexOf(segment);
    const nextSegment = this.line[segmentIndex + 1];
    const remainingSeconds = segment.p + segment.long - splicePosition;
    if (!segment.voice || segment.mode === "dark" || remainingSeconds < 1 || nextSegment?.voice && nextSegment.fade < now + .2 || (this.bent = false, segment.voice.at >= this.tape.calm)) {
      return;
    }
    const replacement = {
      ...segment,
      p: splicePosition,
      from: segment.from + splicePosition - segment.p,
      long: remainingSeconds,
      seam: true,
      gap: 0,
      voice: null
    };
    if (nextSegment) {
      this.reopen(nextSegment);
    }
    segment.long = splicePosition - segment.p;
    this.line.splice(segmentIndex + 1, 0, replacement);
    this.enter(replacement);
    if (nextSegment) {
      this.close(nextSegment);
    }
  }
  bend(targetRate, now) {
    if (Math.abs(targetRate - this.tape.target) < .004) {
      return;
    }
    const {
      tape: clock
    } = this;
    const bendTime = clock.bend(targetRate, now + rateChangeLeadSeconds);
    this.bent = true;
    for (const voice of this.voices) {
      if (voice.level && voice.at <= bendTime) {
        clock.steer(voice.src.playbackRate, bendTime);
      }
    }
    for (const item26 of this.line) {
      if (item26.voice) {
        if (item26.voice.at > bendTime) {
          this.leave(item26);
          this.enter(item26);
        } else {
          if (item26.mode === "dark") {
            this.rise(item26, bendTime);
          }
        }
      }
    }
    for (const extra of this.extras) {
      if (extra.at > bendTime) {
        this.lift(extra);
        this.lay(extra);
      }
    }
  }
  drop(now, spinDown) {
    const {
      mode
    } = this;
    if (!this.started || this.silent || this.wish || mode !== "play" && mode !== "hard" || now < this.rested) {
      return 0;
    }
    const stopTime = now + .008;
    const stopPosition = this.tape.at(stopTime);
    const currentSegment = this.under(stopPosition);
    const beatPosition = this.beat(this.tape.at(stopTime + spinDownReleaseSeconds));
    const barPosition = this.beat(beatPosition, 4);
    const dropPosition = this.tape.when(barPosition) <= stopTime + maxBarWaitSeconds ? barPosition : beatPosition;
    const dropSegment = this.under(dropPosition);
    const endPosition = dropSegment.p + dropSegment.long;
    const nearEnd = endPosition - dropPosition < endGuardSeconds;
    const nextSegment = nearEnd ? this.line[this.line.indexOf(dropSegment) + 1] : null;
    const queuedSwitch = nextSegment?.cut && nextSegment.song !== dropSegment.song ? {
      song: nextSegment.song,
      pos: nextSegment.pos,
      cut: nextSegment.cut
    } : null;
    const songSwitch = mode === "play" ? queuedSwitch ?? this.turn(nearEnd ? endPosition : stopPosition, this.away(stopPosition)) : null;
    const replacement = songSwitch ?? this.renew(stopPosition, dropPosition);
    const {
      song
    } = replacement ?? dropSegment;
    const remainingSlice = {
      from: dropSegment.from + dropPosition - dropSegment.p,
      long: endPosition - dropPosition
    };
    if (!replacement && !dropSegment.cut) {
      return 0;
    }
    this.stop(stopTime, spinDown);
    if (currentSegment.song !== song) {
      this.dj.leave(currentSegment.song, currentSegment.pos);
    }
    this.hush(stopPosition, dropPosition);
    const resumeMode = this.black ? mode : "play";
    const effectRoll = Math.random();
    if (replacement) {
      this.push({
        ...replacement,
        p: dropPosition,
        mode: resumeMode
      });
      this.slam(song, dropPosition);
    } else {
      this.push({
        song,
        pos: dropSegment.pos,
        cut: dropSegment.cut,
        p: dropPosition,
        ...remainingSlice,
        bar: dropSegment.bar,
        mode: resumeMode
      });
    }
    if (spinDown && replacement && effectRoll < .7) {
      this.hand(currentSegment.song, dropPosition, "rewind", -11);
    } else {
      if (effectRoll < .5 && now - this.scratched > scratchCooldownSeconds) {
        this.hand(song, dropPosition, "short", -11);
      }
    }
    const dropTime = this.tape.when(dropPosition);
    this.home = dropPosition;
    this.rested = dropTime + scratchRestSeconds;
    return dropTime;
  }
  renew(stopPosition, dropPosition) {
    const segment = this.under(dropPosition);
    const {
      song
    } = segment;
    const getCachedEntry = pos => {
      const cut = this.crate.get(song, song.form[pos]);
      return cut && {
        song,
        pos,
        cut
      };
    };
    if (song !== this.under(stopPosition).song) {
      return getCachedEntry(segment.pos);
    }
    const lastHookStart = this.line.findLast(value4 => value4.p < stopPosition && startsWithCut(value4) && isHookAtPosition(value4.song, value4.pos))?.p ?? this.opened;
    const candidate = stopPosition - lastHookStart > staleHookSeconds ? this.best(song, dropPosition) : null;
    if (candidate && isHookAtPosition(song, candidate.pos)) {
      return {
        song,
        ...candidate
      };
    }
    const nonBreakPosition = this.dj.past(song, segment.pos);
    if (nonBreakPosition !== segment.pos && this.ago(song, song.form[nonBreakPosition], dropPosition) > pieceAgeLimit) {
      return getCachedEntry(nonBreakPosition);
    }
    return null;
  }
  dark(now, skipBreakdown) {
    if (!this.started || this.silent || this.bill.house) {
      return;
    }
    this.black = true;
    this.calms = 1 / 0;
    const stopTime = Math.max(now, this.starts) + .015;
    const stopPosition = this.tape.at(stopTime);
    const currentSegment = this.under(stopPosition);
    const preferredSong = this.wish?.song ?? this.last.song;
    const preferredEntry = this.best(preferredSong, stopPosition);
    const preferredPieceAgeSeconds = preferredEntry ? this.ago(preferredSong, preferredSong.form[preferredEntry.pos], stopPosition) : 0;
    const alternative = this.wish ? null : this.turn(stopPosition) ?? (preferredPieceAgeSeconds < pieceAgeLimit ? this.turn(stopPosition, 1 / 0, true) : null);
    const song = alternative && (this.fixed || preferredPieceAgeSeconds >= pieceAgeLimit || this.ago(alternative.song, alternative.song.form[alternative.pos], stopPosition) > preferredPieceAgeSeconds) ? alternative.song : preferredSong;
    const entry = song === preferredSong ? preferredEntry : alternative;
    if (entry) {
      this.wish = null;
      this.stop(stopTime);
      if (currentSegment.song !== song) {
        this.dj.leave(currentSegment.song, currentSegment.pos);
      }
      if (skipBreakdown) {
        this.push({
          song,
          ...entry,
          p: this.tape.at(stopTime + .02),
          mode: "hard"
        });
        return;
      }
      this.breakdown(song, entry, this.tape.at(stopTime + .02));
    }
  }
  breakdown(song, entry, positionSeconds) {
    const beatSeconds = 60 / song.bpm;
    const introBeats = Math.max(2, Math.round(riseLeadSeconds / beatSeconds) - riseLeadBeats);
    const {
      heart: heartbeatKeys,
      breath: breathKeys
    } = getSongAccompaniment(song);
    const pieceSeconds = getPieceDurationSeconds(song, song.form[entry.pos]);
    this.push({
      song,
      pos: entry.pos,
      cut: null,
      p: positionSeconds,
      long: introBeats * beatSeconds,
      mode: "dark"
    });
    for (let index16 = .55, index17 = 0; index16 < introBeats * beatSeconds + 1.2; index16 += .98, index17++) {
      this.add(heartbeatKeys[0], positionSeconds + index16, -8 - index17);
      this.add(heartbeatKeys[1], positionSeconds + index16 + .32, -11 - index17);
    }
    this.add(breathKeys[1], positionSeconds + .6, -21);
    this.add(breathKeys[0], positionSeconds + .6 + accompanimentLengths[1] + .35, -19);
    this.push({
      song,
      pos: entry.pos,
      cut: entry.cut,
      p: positionSeconds + introBeats * beatSeconds,
      from: pieceSeconds - riseLeadBeats * beatSeconds,
      long: riseLeadBeats * beatSeconds,
      mode: "dark"
    });
    this.comeBack(song, entry, positionSeconds + (introBeats + riseLeadBeats) * beatSeconds);
  }
  comeBack(song, entry, positionSeconds) {
    this.push({
      song,
      ...entry,
      p: positionSeconds,
      mode: "hard",
      gap: this.hand(song, positionSeconds, "long", -9)
    });
    this.fall(song, positionSeconds);
    this.home = positionSeconds;
    this.rested = this.tape.when(positionSeconds) + minimumRestSeconds;
  }
  light(now) {
    const {
      mode
    } = this;
    this.black = false;
    this.calms = 1 / 0;
    if (mode === "dark") {
      const value4 = now + .01;
      const value5 = this.tape.at(value4);
      const value6 = this.beat(this.tape.at(now + .12));
      const value7 = this.line.find(item27 => item27.cut && Math.abs(item27.p - this.home) < 1e-6);
      if (!value7) {
        return;
      }
      const {
        song,
        pos,
        cut
      } = value7;
      this.stop(value4);
      this.hush(value5, value6);
      this.hand(song, value6, "short", -9);
      this.push({
        song,
        pos,
        cut,
        p: value6,
        mode: "hard"
      });
      this.fall(song, value6);
      this.home = value6;
      const value8 = this.tape.when(value6);
      this.rested = value8 + minimumRestSeconds;
      this.calms = value8 + (boostBars - .5) * 240 / song.bpm;
      this.hooks.onDrop(value8);
    } else if (mode === "hard") {
      const value9 = this.tape.at(now + .05);
      const value10 = this.under(value9);
      const value11 = this.tape.when(value10.p - value10.from + Math.ceil(this.bars(value10, value9) - 1e-6) * 240 / value10.song.bpm);
      for (const item26 of this.line) {
        if (item26.mode === "hard") {
          item26.mode = "play";
          const voice = item26.voice;
          if (!voice || !voice.level || voice.end < 1 / 0) {
            continue;
          }
          voice.level = decibelsToGain(item26.song.gain);
          voice.g.gain.setTargetAtTime(voice.level, Math.max(value11, voice.at + .03), .04);
        }
      }
    }
  }
  again(now) {
    if (!this.black || this.mode !== "hard") {
      return false;
    }
    const stopTime = now + .02;
    const stopPosition = this.tape.at(stopTime);
    const restartPosition = this.beat(this.tape.at(stopTime + 1.1));
    const {
      song
    } = this.under(stopPosition);
    const entry = this.best(song, stopPosition);
    if (entry) {
      this.stop(stopTime);
      this.push({
        song,
        pos: entry.pos,
        cut: null,
        p: stopPosition,
        long: restartPosition - stopPosition,
        mode: "dark"
      });
      this.comeBack(song, entry, restartPosition);
      return true;
    }
    return false;
  }
  point(now) {
    if (!this.started || this.silent || this.bill.house) {
      return;
    }
    const alreadyFixed = !!this.fixed;
    const gamePointSong = this.fixed = this.bill.point ?? this.last.song;
    const positionSeconds = this.tape.at(now + .03);
    const currentSegment = this.under(positionSeconds);
    const entry = this.best(gamePointSong, positionSeconds);
    if (alreadyFixed && currentSegment.song === gamePointSong && (now < this.rested || entry && this.ago(gamePointSong, gamePointSong.form[entry.pos], positionSeconds) < pieceAgeLimit)) {
      return;
    }
    if (!entry) {
      if (this.wish) {
        this.wish = {
          ...this.wish,
          song: gamePointSong,
          pos: this.dj.place(gamePointSong, gamePointSong.hooks[0], 0)
        };
      }
      return;
    }
    this.wish = null;
    if (currentSegment.mode === "dark") {
      const value4 = currentSegment.p + currentSegment.long;
      this.clear(value4);
      if (!currentSegment.cut) {
        this.push({
          song: gamePointSong,
          pos: entry.pos,
          cut: entry.cut,
          p: value4,
          from: getPieceDurationSeconds(gamePointSong, gamePointSong.form[entry.pos]) - riseLeadBeats * 60 / gamePointSong.bpm,
          mode: "dark"
        });
      }
      this.comeBack(gamePointSong, entry, this.last.p + this.last.long);
      return;
    }
    if (this.home > positionSeconds) {
      const home = this.home;
      this.clear(home);
      this.push({
        song: gamePointSong,
        ...entry,
        p: home
      });
      this.slam(gamePointSong, home);
      return;
    }
    const switchPosition = this.beat(this.tape.at(now + rewindDuration + .05));
    const outgoingSong = this.under(switchPosition).song;
    this.dj.leave(outgoingSong, this.under(switchPosition).pos);
    this.clear(switchPosition);
    this.push({
      song: gamePointSong,
      ...entry,
      p: switchPosition,
      gap: this.hand(outgoingSong, switchPosition, "rewind", -5)
    });
    this.slam(gamePointSong, switchPosition);
    this.rested = this.tape.when(switchPosition) + scratchRestSeconds / 2;
  }
  finish(now) {
    if (!this.started || this.bill.house) {
      return;
    }
    const stopTime = Math.max(now, this.starts) + .008;
    const stopPosition = this.tape.at(stopTime);
    this.stop(stopTime);
    this.hush(stopPosition, stopPosition);
    this.silent = true;
    this.home = -1;
    const resultsPlaylist = this.dj.bill("results");
    if (resultsPlaylist.songs.length) {
      this.change(resultsPlaylist, now, now + resultsDelaySeconds);
      this.wish.patience = 1 / 0;
    }
  }
  stab(intensity2, now) {
    if (intensity2 <= 1 || !this.started || this.silent || this.wish || this.mode !== "play" || this.tape.at(now) < this.home + 4 || now - this.scratched < scratchCooldownSeconds || Math.random() < .4) {
      return;
    }
    const {
      song
    } = this.under(this.tape.at(now));
    const leadSeconds = 4 * getSongAccompaniment(song).step;
    this.hand(song, this.beat(this.tape.at(now + leadSeconds + .05)), "long", -8);
  }
  nextBarLine() {
    const segment = this.under(this.tape.at(this.ctx.currentTime));
    const positionSeconds = this.tape.at(this.ctx.currentTime + .02);
    return this.tape.when(segment.p - segment.from + Math.ceil(this.bars(segment, positionSeconds)) * 240 / segment.song.bpm);
  }
  read(contextTime, beatState) {
    const positionSeconds = this.started ? this.tape.at(contextTime) : -1;
    if (positionSeconds < 0) {
      return false;
    }
    const segment = this.under(positionSeconds);
    const elapsedBars = Math.max(0, this.bars(segment, positionSeconds));
    const wholeBars = Math.floor(elapsedBars + 1e-9);
    beatState.bpm = segment.song.bpm * this.tape.speed(contextTime);
    beatState.bar = segment.bar + wholeBars;
    beatState.phase = Math.min(.9999, Math.max(0, elapsedBars - wholeBars));
    return true;
  }
  fadeOut(startTime, durationSeconds) {
    if (!this.started) {
      this.dead = 0;
      return;
    }
    this.dj.leave(this.last.song, this.under(this.tape.at(startTime)).pos);
    this.dead = Math.min(this.dead, startTime + durationSeconds);
    this.out.gain.setTargetAtTime(0, startTime, durationSeconds / 4);
    for (const extra of this.extras) {
      extra.g.gain.setTargetAtTime(0, startTime, durationSeconds / 4);
    }
  }
  get over() {
    return this.ctx.currentTime > this.dead + .4;
  }
  dispose() {
    for (const item26 of [...this.voices]) {
      this.kill(item26);
    }
    for (const extra of this.extras) {
      this.lift(extra);
      extra.g.disconnect();
    }
    this.out.disconnect();
    this.behind.disconnect();
  }
}
const startsWithCut = segment => !!segment.cut && segment.from < .01 && segment.mode !== "dark";
const describeSongPiece = (song, piece) => `${song.id} ${song.pieces[piece].at}`;

export { LicensedMusicDeck }
