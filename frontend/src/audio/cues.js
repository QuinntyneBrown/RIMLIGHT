// Court and athlete sound recipes, cues and mixer events. See issues 082, 086.

import { buildUiCueKit } from './kits.js'
import { AudioMixer } from './mixer.js'
import { EffectVoicePool } from './voices.js'
import { MusicDeckController, scoreForCue } from './score.js'
import { getSongAccompaniment } from './accompaniment.js'
import { CrowdMixer } from './audience.js'
import { CourtAmbience } from './location.js'
import { CourtCuePlayer } from './player.js'
import { clamp } from '../match/math.js'
import { decibelsToGain } from './synthesis.js'

const maxEffectVoices = 28;
const cueLifetimeSeconds = .6;
const suspendedCueLifetimeSeconds = 2;
const staleCueTicks = 40;
const uncertaintyLimitSeconds = .4;
const nearWinScore = 7;
const listenIntervalSeconds = 8;
const chargedThreshold = .8;
const recentEffectTicks = 6;
const uiCueKit = buildUiCueKit();
const requestUiSounds = bank => bank.request("ui", uiCueKit.jobs, 100);
// Apply pace and darkness to the mix, flag events more than 40 ticks behind live play while still forwarding them to ambience, and retry missing UI takes on audio ticks.
class GameAudioEngine {
  constructor(context, bank, recordLibrary, musicSelector) {
    this.ctx = context;
    this.bank = bank;
    requestUiSounds(bank);
    this.mixer = new AudioMixer(context, bank);
    this.voices = new EffectVoicePool(context, bank, maxEffectVoices);
    this.music = new MusicDeckController(context, bank, recordLibrary, musicSelector, {
      record: this.mixer.records,
      dry: this.mixer.music,
      verb: this.mixer.musicVerb
    }, {
      onBeat: (x, y, z) => this.crowd.beat(x, y, z),
      onDrop: value4 => {
        this.crowd.release(value4);
        this.mixer.part(value4);
      },
      onRecord: song => {
        this.song = song;
        if (this.listen > context.currentTime) {
          this.listen = context.currentTime + listenIntervalSeconds;
        }
        const {
          bill
        } = this.music;
        const value4 = song ? getSongAccompaniment(song) : bill && scoreForCue(bill.id);
        if (this.inMatch && value4) {
          this.court.tune(value4);
          this.air.tune(value4);
        }
        this.onSong();
      }
    });
    this.crowd = new CrowdMixer(context, bank, this.mixer, this.voices);
    this.air = new CourtAmbience(context, bank, this.mixer, this.voices, () => this.music.nextBarLine());
    this.court = new CourtCuePlayer(context, bank, this.mixer, this.voices, this.crowd, {
      stab: value4 => this.music.stab(value4, context.currentTime),
      drop: value4 => this.charged ? 0 : this.music.drop(context.currentTime, value4)
    });
  }
  mixer;
  voices;
  music;
  crowd;
  court;
  air;
  song = null;
  onSong = () => {};
  clock = 0;
  late = [];
  inMatch = false;
  dark = false;
  doubt = 0;
  stateTick = 0;
  closing = false;
  charged = false;
  hidden = false;
  held = -1;
  listen = 0;
  lastTap = new Map();
  setVolumes(volumes) {
    this.mixer.setVolumes(volumes);
  }
  playMusic(bill, fadeSeconds = 1, delaySeconds = 0) {
    this.reset();
    this.music.play(bill, fadeSeconds, delaySeconds);
    if (!bill) {
      this.song = null;
      this.onSong();
    }
  }
  pick(bill) {
    this.listen = this.ctx.currentTime + listenIntervalSeconds;
    this.music.play(bill, .6);
    if (this.closing && bill.point) {
      this.music.point(this.ctx.currentTime);
    }
  }
  set away(hidden) {
    this.hidden = hidden;
    if (hidden) {
      this.mixer.setPaused(true);
    }
    this.mixer.leave(hidden);
  }
  setCourt(courtId, bill) {
    const tuning = bill && (bill.songs.length ? getSongAccompaniment(bill.songs[0]) : scoreForCue(bill.id));
    this.reset();
    this.inMatch = !!courtId;
    this.court.setCourt(courtId, tuning);
    this.crowd.setCourt(courtId);
    this.air.setCourt(courtId, tuning);
  }
  reset() {
    if (this.dark) {
      this.crowd.lightsOn();
    }
    this.stateTick = 0;
    this.held = -1;
    this.dark = this.closing = this.charged = false;
    this.doubt = 0;
  }
  onEvent(event) {
    const isStale = event.tick < this.stateTick - staleCueTicks;
    if (!isStale) {
      if (event.type === "lightsOut") {
        this.lights(true);
      } else {
        if (event.type === "lightsOn") {
          this.lights(false);
        } else {
          if (event.type === "gamePoint") {
            this.closing = true;
            this.music.point(this.ctx.currentTime);
          } else {
            if (event.type === "win") {
              this.lights(false);
              this.music.finish(this.ctx.currentTime);
            }
          }
        }
      }
    }
    this.court.onEvent(event, isStale);
    this.air.answer(event);
  }
  lights(lightsOut, fromState = false) {
    if (lightsOut !== this.dark) {
      this.dark = lightsOut;
      this.doubt = 0;
      if (lightsOut) {
        this.music.dark(this.ctx.currentTime, fromState);
        if (!fromState) {
          this.crowd.lightsOut();
        }
      } else {
        this.crowd.lightsOn();
        this.music.light(this.ctx.currentTime);
      }
    }
  }
  update(deltaSeconds, frame) {
    const {
      state,
      slow: pace,
      paused
    } = frame;
    const now = this.ctx.currentTime;
    this.court.listen(frame.x, frame.z, frame.side);
    this.air.lx = frame.x;
    if (!paused) {
      this.listen = 0;
    }
    this.mixer.setPaused(this.hidden || paused && now > this.listen);
    this.crowd.update(deltaSeconds, frame.hype, state, paused);
    this.air.update(deltaSeconds, frame.lightsOut, paused, this.clock);
    if (state) {
      this.follow(deltaSeconds, state, pace, paused);
    }
    let musicEnergy = this.inMatch ? this.crowd.energy : .5;
    if (state && Math.max(state.run[0], state.run[1]) >= 5) {
      musicEnergy += .12;
    }
    if (state && state.powTeam >= 0) {
      musicEnergy = Math.max(musicEnergy + .15, .7);
    }
    if (this.closing) {
      musicEnergy = Math.max(musicEnergy, .6);
    }
    this.music.energy = clamp(musicEnergy, 0, 1);
    const slowdown = 1 - clamp(pace, .2, 1);
    this.music.bend(1 - slowdown * .38, now);
    this.voices.setBend(1 - slowdown * .45);
    const darknessOctaves = this.inMatch ? 0 : frame.lightsOut * 4;
    for (const item26 of [this.mixer.music, this.mixer.records]) {
      this.mixer.tone(item26, 2e4 * Math.pow(2, -5.2 * slowdown - darknessOctaves), .08);
    }
  }
  follow(deltaSeconds, state, pace, paused) {
    this.stateTick = state.tick;
    this.court.update(deltaSeconds, state, pace, paused);
    this.music.near = Math.max(...state.score) >= nearWinScore;
    this.charged = Math.max(...state.volt) >= chargedThreshold;
    const lightsOut = state.lightsTeam >= 0 && state.winner < 0;
    this.doubt = lightsOut === this.dark ? 0 : this.doubt + deltaSeconds;
    if (this.doubt > uncertaintyLimitSeconds) {
      this.lights(lightsOut, true);
    }
    if (paused) {
      if (this.held < 0 && this.dark && this.music.mode === "dark") {
        this.held = state.tick;
      }
      return;
    }
    if (this.held >= 0 && state.tick - this.held < recentEffectTicks && this.dark && this.music.again(this.ctx.currentTime)) {
      this.crowd.lightsOut();
    }
    this.held = -1;
  }
  ui(cueId) {
    const cue = uiCueKit.sounds.get(cueId);
    const now = this.ctx.currentTime;
    if (!cue || now - (this.lastTap.get(cueId) ?? -9) < cue.gap) {
      return;
    }
    const takes = cue.takes[0];
    const bufferKey = takes[Math.floor(Math.random() * takes.length)];
    if (!this.bank.has(bufferKey)) {
      this.late.push({
        id: cueId,
        until: now + (this.ctx.state === "running" ? cueLifetimeSeconds : suspendedCueLifetimeSeconds)
      });
      return;
    }
    this.lastTap.set(cueId, now);
    this.voices.play(bufferKey, {
      gain: decibelsToGain(cue.db + (Math.random() - .5) * cue.vary),
      rate: Math.pow(2, (Math.random() - .5) * 2 * cue.cents / 1200),
      prio: cue.prio,
      to: this.mixer.ui
    });
  }
  tick(lookaheadSeconds) {
    const now = this.ctx.currentTime;
    this.voices.tick();
    this.music.tick(now, lookaheadSeconds);
    for (const item26 of this.late.splice(0)) {
      if (item26.until > now) {
        this.ui(item26.id);
      }
    }
  }
}

export { GameAudioEngine, requestUiSounds }
