// Audio lifecycle, volume, unlock and service creation. See issues 087.

import { courts } from '../catalog/courts.js'
import { SoundBank } from './bank.js'
import { MusicPieceCache } from './pieces.js'
import { MusicSelector, findSongById, musicCatalog, nonCourtMusicCues } from './playlist.js'
import { GameAudioEngine, requestUiSounds } from './cues.js'
import { preloadScore, scoreForCue } from './score.js'
import { proceduralScoresById } from './scores.js'
import { proceduralMusicChoice } from './synthesis.js'
import { buildCourtMaterialCueKit } from './kits.js'

// Run the audio scheduler every 25 ms and let a frame update catch up when the last running tick is older than that interval.
const audioTickMs = 25;
const minimumLookahead = .2;
// Use a fixed 1.4-second scheduling horizon while a court is active and the document is hidden.
const hiddenLookahead = 1.4;
// Schedule music eight seconds ahead outside a court, including when a track is requested before unlock.
const menuLookahead = 8;
const maximumStall = 1.2;
const stallDecaySeconds = 8;
// Limit the wait for resume to 1,200 ms without cancelling the browser request or treating the timeout as a running context.
const resumeTimeoutMs = 1200;
// Replay the latest pending UI cue only if it is under two seconds old, with an infinite age marking a cue already attempted during user activation.
const firstCueTimeoutMs = 2e3;
const musicGraceMs = 900;
// Allow an immediate first retry, then space retries from UI cues and frame updates at least one second apart while the page is visible.
const resumeCooldownMs = 1e3;
const mixerLatency = .006;
const proceduralLatency = .006;
// Index the court roster so preparation ignores unknown IDs and setting an unknown court clears the active court.
const venuesWithMusic = new Set(courts.map(record => record.id));
// Resolve a validated court ID to its music key for preloading, entering play or rebuilding the engine.
const courtMusic = courtId => courts.find(record => record.id === courtId).music;
// Keep finite audio inputs including zero and substitute the caller's fallback for missing or nonfinite readings.
const finiteOr = (value, fallback) => Number.isFinite(value) ? value : fallback;
// Reuse the frame when the sum of its five numeric inputs is finite and otherwise repair invalid hype, darkness, speed and listener coordinates in a copy.
const sanitizeAudioFrame = frame => Number.isFinite(frame.hype + frame.lightsOut + frame.slow + frame.x + frame.z) ? frame : {
  ...frame,
  hype: finiteOr(frame.hype, .2),
  lightsOut: finiteOr(frame.lightsOut, 0),
  slow: finiteOr(frame.slow, 1),
  x: finiteOr(frame.x, 0),
  z: finiteOr(frame.z, 0)
};
// Resume a suspended context in place, restore the saved mix, cast, court and music when opening a replacement, and stop each context's scheduler once that context closes.
class AudioService {
  bank = new SoundBank();
  crate = new MusicPieceCache();
  dj = new MusicSelector();
  ctx = null;
  engine = null;
  volumes = {
    master: 1,
    music: .6,
    sfx: .9,
    crowd: .7,
    voice: .8
  };
  track = null;
  last = null;
  court = null;
  cast = null;
  stall = 0;
  clock = {
    phase: 0,
    bar: 0,
    bpm: 90
  };
  first = null;
  ticked = 0;
  time = 0;
  complaints = 0;
  awake = false;
  roused = -resumeCooldownMs;
  curious = new Set();
  coming = null;
  songs;
  constructor() {
    const getCurrentSong = () => this.engine?.song ?? null;
    const getSongChoice = () => this.dj.choice;
    const getReadyUpcomingSong = () => {
      const coming = this.coming;
      if (coming && this.crate.get(coming, coming.form[this.dj.start(coming)])) {
        return coming;
      }
      return null;
    };
    this.songs = {
      list: musicCatalog,
      get now() {
        return getCurrentSong();
      },
      get next() {
        return getReadyUpcomingSong();
      },
      get choice() {
        return getSongChoice();
      },
      choose: value4 => this.choose(value4),
      onChange: value4 => {
        this.curious.add(value4);
        return () => {
          this.curious.delete(value4);
        };
      }
    };
    requestUiSounds(this.bank);
    if (globalThis.AudioContext) {
      this.safely(() => this.open());
    }
    setTimeout(() => {
      const [songs] = this.dj.bill("menu").songs;
      if (this.engine && !this.track && !this.crate.idle && !this.crate.came(songs, songs.form[this.dj.start(songs)])) {
        preloadScore(this.bank, scoreForCue("menu"), 90);
      }
    }, musicGraceMs);
    globalThis.document?.addEventListener("visibilitychange", () => {
      this.tick();
      if (this.engine) {
        this.engine.away = document.hidden;
      }
      if (!document.hidden && this.ctx && this.ctx.state !== "running") {
        this.unlock();
      }
    });
  }
  get unlocked() {
    return this.ctx?.state === "running";
  }
  safely(audioOperation) {
    try {
      audioOperation();
    } catch (error) {
      if (this.complaints++ < 5) {
        console.warn("audio:", error);
      }
    }
  }
  async unlock() {
    if (!this.unlocked) {
      try {
        if (!this.ctx || this.ctx.state === "closed") {
          this.open();
        }
        const {
          ctx
        } = this;
        await Promise.race([ctx.resume(), new Promise(resolve => setTimeout(resolve, resumeTimeoutMs))]);
        this.tick();
      } catch (error) {
        if (!this.complaints++) {
          console.warn("audio: not available here", error);
        }
      }
    }
  }
  rouse() {
    const nowMs = performance.now();
    if (!(nowMs - this.roused < resumeCooldownMs || globalThis.document?.hidden)) {
      this.roused = nowMs;
      this.unlock();
    }
  }
  open() {
    let context;
    try {
      context = new AudioContext({
        latencyHint: "interactive",
        sampleRate: 48e3
      });
    } catch {
      context = new AudioContext();
    }
    this.ctx = context;
    this.engine = new GameAudioEngine(context, this.bank, this.crate, this.dj);
    this.engine.onSong = () => {
      for (const curiou of this.curious) {
        curiou();
      }
    };
    this.engine.setVolumes(this.volumes);
    if (this.cast) {
      this.engine.court.cast = this.cast;
    }
    this.engine.setCourt(this.court, this.court && this.dj.bill(courtMusic(this.court)));
    if (this.track) {
      this.engine.playMusic(this.dj.bill(this.track), 0);
    } else {
      this.engine.music.expect(this.dj.bill("menu"));
    }
    const tickTimer = setInterval(() => {
      if (context.state === "closed") {
        clearInterval(tickTimer);
      } else {
        this.tick();
      }
    }, audioTickMs);
  }
  tick() {
    if (!this.engine || !this.unlocked) {
      return;
    }
    const nowMs = performance.now();
    const elapsedSeconds = (nowMs - this.ticked) / 1e3;
    const {
      first: pendingUiCue
    } = this;
    this.ticked = nowMs;
    this.awake = true;
    this.first = null;
    if (pendingUiCue && nowMs - pendingUiCue.at < firstCueTimeoutMs) {
      this.ui(pendingUiCue.id);
    }
    this.stall = Math.max(Math.min(elapsedSeconds, maximumStall), this.stall * Math.exp(-elapsedSeconds / stallDecaySeconds));
    this.safely(() => this.engine.tick(this.court ? globalThis.document?.hidden ? hiddenLookahead : Math.max(minimumLookahead, 1.2 * this.stall + .05) : menuLookahead));
  }
  setVolumes(volumes) {
    this.volumes = {
      master: finiteOr(volumes.master, 1),
      music: finiteOr(volumes.music, 1),
      sfx: finiteOr(volumes.sfx, 1),
      crowd: finiteOr(volumes.crowd, 1),
      voice: finiteOr(volumes.voice, 1)
    };
    this.crate.shut = !this.volumes.music || !this.volumes.master;
    this.engine?.setVolumes(this.volumes);
  }
  playMusic(cue, fadeSeconds, delaySeconds) {
    const {
      dj: selector
    } = this;
    const trackId = this.track = cue && proceduralScoresById[cue] ? cue : null;
    this.coming = null;
    if (trackId && !nonCourtMusicCues.has(trackId)) {
      selector.opened(trackId);
      this.last = trackId;
    }
    this.safely(() => {
      if (!this.unlocked && this.engine && this.engine.music.bill?.id !== trackId) {
        this.engine.music.forget();
      }
      this.engine?.playMusic(trackId ? selector.bill(trackId) : null, fadeSeconds, delaySeconds);
      const value4 = trackId === "menu" ? selector.bill("select") : trackId === "results" && this.last ? selector.bill(this.last, true) : null;
      if (value4) {
        this.engine?.music.expect(value4);
      }
    });
    if (this.unlocked) {
      this.tick();
    } else {
      if (!this.court) {
        this.safely(() => this.engine?.music.tick(this.ctx.currentTime, menuLookahead));
      }
    }
  }
  choose(songId) {
    this.dj.choice = songId === proceduralMusicChoice || songId && findSongById(songId) ? songId : null;
    if (this.track) {
      this.safely(() => this.engine?.pick(this.dj.bill(this.track)));
    }
    for (const curiou of this.curious) {
      curiou();
    }
  }
  setCourt(court) {
    this.court = court && venuesWithMusic.has(court) ? court : null;
    this.safely(() => this.engine?.setCourt(this.court, this.court && this.dj.bill(courtMusic(this.court), true)));
  }
  prepare(court) {
    if (!venuesWithMusic.has(court)) {
      return;
    }
    this.bank.keep("court", court, buildCourtMaterialCueKit(court).jobs, 65, 2);
    const upcomingBill = this.dj.bill(courtMusic(court), true);
    this.coming = upcomingBill.songs[0] ?? null;
    this.safely(() => this.engine?.music.expect(upcomingBill));
    scoreForCue("results");
    this.tick();
  }
  setCast(voiceRates) {
    this.cast = voiceRates;
    if (this.engine) {
      this.engine.court.cast = voiceRates;
    }
  }
  update(deltaSeconds, frame) {
    this.time += deltaSeconds;
    if (this.awake && !this.unlocked) {
      this.rouse();
    }
    if (!(!this.engine || !this.unlocked)) {
      this.engine.clock = this.time;
      this.safely(() => this.engine.update(deltaSeconds, sanitizeAudioFrame(frame)));
      if (performance.now() - this.ticked > audioTickMs) {
        this.tick();
      }
    }
  }
  passing(cue) {
    if (this.unlocked) {
      this.safely(() => this.engine?.air.passing(cue));
    }
  }
  onEvent(event) {
    if (this.unlocked) {
      this.safely(() => this.engine?.onEvent(event));
    }
  }
  onBeat(beat, replay = false) {
    if (this.unlocked) {
      this.safely(() => this.engine?.court.onBeat(beat, replay));
    }
  }
  ui(id) {
    const {
      unlocked: isRunning
    } = this;
    const tryDuringActivation = !isRunning && !this.first && !!globalThis.navigator?.userActivation?.isActive;
    if (isRunning || tryDuringActivation) {
      this.safely(() => this.engine?.ui(id));
    }
    if (!isRunning) {
      this.first = {
        id,
        at: tryDuringActivation ? -1 / 0 : performance.now()
      };
      this.rouse();
    }
  }
  get beat() {
    const {
      ctx: context,
      clock: beatClock
    } = this;
    if (context && this.unlocked && this.engine.music.read(context.currentTime - (context.outputLatency || context.baseLatency || 0) - mixerLatency - (this.engine.song ? 0 : proceduralLatency), beatClock)) {
      return beatClock;
    }
    const scoreDefinition = this.track ? proceduralScoresById[this.track] : null;
    const firstSong = this.track ? this.dj.bill(this.track).songs[0] : null;
    beatClock.bpm = firstSong ? firstSong.bpm : scoreDefinition ? scoreDefinition.bpm / (scoreDefinition.half ? 2 : 1) : 90;
    const elapsedBars = performance.now() / 24e4 * beatClock.bpm;
    beatClock.phase = elapsedBars % 1;
    beatClock.bar = Math.floor(elapsedBars);
    return beatClock;
  }
}
// Give each application instance its own audio service so routes and matches can share the same sound bank, music cache and playback engine.
function createAudioService() {
  return new AudioService();
}

export { createAudioService }
