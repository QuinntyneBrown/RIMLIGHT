// Court and athlete sound recipes, cues and mixer events. See issues 082, 086.

import { ambienceKey, buildAmbienceCueKit, impulseKey } from './kits.js'
import { courtSoundProfiles, defaultCourtAcoustics } from './soundscapes.js'
import { decibelsToGain } from './synthesis.js'
import { clamp } from '../match/math.js'

const shotLookaheadSeconds = .1;
const ambienceDarknessLimit = .3;
// Fade the old bed and clear queued answers on a court change, apply the room when its impulse is cached and schedule ambient sounds from timers, darkness, music bars and game events.
class CourtAmbience {
  constructor(context, bank, mixer, voices, nextBarLine) {
    this.ctx = context;
    this.bank = bank;
    this.mixer = mixer;
    this.voices = voices;
    this.barLine = nextBarLine;
  }
  lx = 0;
  id = null;
  kit = null;
  other = null;
  bed = null;
  asked = false;
  wait = [];
  lap = [];
  stands = "underline";
  next = 0;
  busy = 0;
  out = false;
  due = [];
  held = new Map();
  told = new Set();
  went = new Map();
  setCourt(courtId, tuning) {
    if (this.bed) {
      this.voices.stop(this.bed, .3);
    }
    this.bed = null;
    this.id = courtId;
    this.asked = false;
    this.due.length = this.lap.length = 0;
    this.held.clear();
    this.kit = courtId ? buildAmbienceCueKit(courtId, tuning) : null;
    this.other = null;
    if (this.kit) {
      this.bank.keep("air", courtId, this.kit.jobs, 30, 1);
    }
    this.wait = courtId ? courtSoundProfiles[courtId].shots.map(item29 => (item29.every ?? 1 / 0) * (.25 + .3 * Math.random())) : [];
    if (courtId && courtId !== this.stands) {
      this.stands = courtId;
      this.next = this.busy = 0;
      this.out = false;
    }
  }
  tune(tuning) {
    if (this.id) {
      this.other = buildAmbienceCueKit(this.id, tuning);
      this.bank.keep("air", `${this.id} ${tuning.tonic}`, this.other.jobs, 30, 2);
    }
  }
  passing(cueId) {
    const now = this.ctx.currentTime;
    this.told.add(cueId);
    if (this.id && now - (this.went.get(cueId) ?? -9) > 2) {
      this.shoot(cueId, now, 1, courtSoundProfiles[this.id].shots.find(record => record.id === cueId)?.x);
    }
  }
  shoot(cueId, startTime, intensity2, sourceX) {
    const cue = this.kit?.sounds.get(cueId);
    if (!cue) {
      return;
    }
    const takes = cue.takes[0];
    this.went.set(cueId, startTime);
    this.voices.play(takes[Math.floor(Math.random() * takes.length)], {
      at: startTime,
      gain: decibelsToGain(cue.db - 10 * (1 - clamp(intensity2, 0, 1)) + (Math.random() - .5) * cue.vary),
      prio: 1,
      to: this.mixer.air,
      pan: sourceX === undefined ? (Math.random() - .5) * 1.3 : clamp((sourceX - this.lx) / 15, -.85, .85),
      rate: Math.pow(2, (Math.random() - .5) * 2 * cue.cents / 1200)
    });
  }
  answer(event) {
    if (!this.id) {
      return;
    }
    const now = this.ctx.currentTime;
    for (const answer of courtSoundProfiles[this.id].answers) {
      if (answer.on.includes(event.type) && event.v >= (answer.from ?? -1 / 0)) {
        if (now < (this.held.get(answer.id) ?? 0)) {
          continue;
        }
        this.held.set(answer.id, now + (answer.gap ?? 0));
        if (answer.times) {
          for (let index16 = this.due.length - 1; index16 >= 0; index16--) {
            if (this.due[index16].a === answer) {
              this.due.splice(index16, 1);
            }
          }
        }
        const [value4, value5] = answer.times ?? [1, 0];
        const values2 = typeof answer.x == "object" ? answer.x : null;
        const value6 = values2 && value4 === 1 ? Math.floor(Math.random() * values2.length) : 0;
        for (let index17 = 0; index17 < value4; index17++) {
          const value7 = values2 ? values2[(value6 + index17) % values2.length] : answer.x === "there" ? event.x : answer.x === undefined ? this.lx : answer.x;
          this.due.push({
            a: answer,
            x: value7,
            in: (answer.after ?? 0) + index17 * value5
          });
        }
      }
    }
  }
  trains(cue, darkness, elapsedSeconds) {
    const {
      first: firstDelay,
      every: intervalSeconds,
      lasts: durationSeconds,
      lead: leadSeconds,
      called: callDelay
    } = cue.timetable;
    const lightsOut = darkness > .5;
    let passTime = 0;
    if (lightsOut && !this.out && elapsedSeconds > this.busy) {
      passTime = elapsedSeconds + callDelay;
    } else {
      if (this.next) {
        if (this.id && elapsedSeconds >= this.next - leadSeconds && elapsedSeconds > this.busy) {
          passTime = Math.max(elapsedSeconds, this.next);
        }
      } else {
        this.next = elapsedSeconds + firstDelay;
      }
    }
    this.out = lightsOut;
    if (passTime) {
      this.busy = passTime + durationSeconds;
      this.next = passTime + intervalSeconds;
      this.shoot(cue.id, this.ctx.currentTime + Math.max(0, passTime - elapsedSeconds - leadSeconds), 1);
    }
  }
  update(deltaSeconds, darkness, paused, elapsedSeconds) {
    if (this.other && this.bank.progress(this.other.jobs) === 1) {
      this.kit = this.other;
      this.other = null;
    }
    if (!this.asked && this.bank.has(impulseKey(this.id))) {
      this.asked = true;
      this.mixer.setSpace((this.id ? courtSoundProfiles[this.id] : {
        space: defaultCourtAcoustics
      }).space, impulseKey(this.id));
    }
    for (const shot of courtSoundProfiles[this.stands].shots) {
      if (shot.timetable && !this.told.has(shot.id)) {
        this.trains(shot, darkness, elapsedSeconds);
      }
    }
    if (!this.id) {
      return;
    }
    const profile = courtSoundProfiles[this.id];
    const now = this.ctx.currentTime;
    profile.shots.forEach((record, index17) => {
      if (!record.lap || this.told.has(record.id)) {
        return;
      }
      const [lap, lap2] = record.lap;
      const rounded = Math.floor((elapsedSeconds + shotLookaheadSeconds - lap2) / lap);
      const value5 = lap2 + rounded * lap - elapsedSeconds;
      if (this.lap[index17] !== undefined && rounded !== this.lap[index17] && value5 > -shotLookaheadSeconds && darkness < ambienceDarknessLimit) {
        this.shoot(record.id, record.bar ? this.barLine() : now + Math.max(0, value5), .75 + .25 * Math.random(), record.x);
      }
      this.lap[index17] = rounded;
    });
    if (!paused) {
      if (!this.bed) {
        this.bed = this.voices.play(ambienceKey(this.id), {
          gain: decibelsToGain(profile.bed),
          to: this.mixer.air,
          prio: 3,
          loop: true,
          fadeIn: 1.5
        });
      }
      for (let index16 = this.due.length - 1; index16 >= 0; index16--) {
        const value4 = this.due[index16];
        if (!((value4.in -= deltaSeconds) > shotLookaheadSeconds)) {
          this.shoot(value4.a.id, now + Math.max(0, value4.in), value4.a.v ?? 1, value4.x);
          this.due.splice(index16, 1);
        }
      }
      profile.shots.forEach((record, index17) => {
        if (!(!record.every || this.told.has(record.id))) {
          this.wait[index17] -= deltaSeconds;
          if (!(this.wait[index17] > 0)) {
            this.wait[index17] = record.every * (.6 + .8 * Math.random());
            if (darkness < ambienceDarknessLimit) {
              this.shoot(record.id, record.bar ? this.barLine() : now, .6 + .4 * Math.random(), record.x);
            }
          }
        }
      });
    }
  }
}

export { CourtAmbience }
