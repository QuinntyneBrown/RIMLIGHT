// Court and athlete sound recipes, cues and mixer events. See issues 082, 086.

import { clamp } from '../match/math.js'
import { buildCrowdCueKit, crowdBedKeys } from './kits.js'
import { courtSoundProfiles } from './soundscapes.js'
import { decibelsToGain } from './synthesis.js'
import { clapLeadSeconds } from './crowd.js'
import { ballModes } from '../catalog/rules.js'
import { smoothParameter } from './parameters.js'

const crowdReturnSeconds = .1;
const smoothStepGain = (low, high, value) => {
  const value2 = clamp((value - low) / (high - low), 0, 1);
  return value2 * value2 * (3 - 2 * value2);
};
// Mix three crowd loops from hype, tension and darkness, check reaction gaps at trigger time and synchronize claps and the return roar with the music.
class CrowdMixer {
  constructor(context, bank, mixer, voices) {
    this.ctx = context;
    this.bank = bank;
    this.mixer = mixer;
    this.voices = voices;
  }
  kit = buildCrowdCueKit();
  loops = {};
  last = new Map();
  place = null;
  energy = .2;
  push = 0;
  tension = 0;
  hold = 0;
  awe = 0;
  awed = 0;
  down = 0;
  back = 1 / 0;
  due = [];
  calls = 0;
  setCourt(courtId) {
    this.place = courtId ? courtSoundProfiles[courtId].crowd : null;
    if (this.place) {
      this.bank.request("crowd", this.kit.jobs, 60);
    } else {
      for (const item26 of Object.keys(this.loops)) {
        this.voices.stop(this.loops[item26].v, .25);
        delete this.loops[item26];
      }
    }
    this.push = this.tension = this.hold = this.awe = this.down = 0;
    this.back = 1 / 0;
    this.energy = .2;
  }
  lift(amount) {
    this.push = Math.min(1, this.push + amount);
  }
  drop(amount) {
    this.push = Math.max(-.3, this.push - amount);
  }
  react(cueId, intensity2, sourceX, delaySeconds = .05) {
    const cue = this.kit.sounds.get(cueId);
    const now = this.ctx.currentTime;
    if (!cue || !this.place) {
      return;
    }
    if (this.hold > .5 && cueId !== "gasp") {
      intensity2 *= .35;
    }
    let history = this.last.get(cueId);
    if (!history) {
      this.last.set(cueId, history = {
        t: -9,
        take: 0
      });
    }
    if (now - history.t < cue.gap) {
      return;
    }
    history.t = now;
    const takes = cue.takes[Math.min(cue.takes.length - 1, Math.floor(intensity2 * cue.takes.length))];
    history.take = (history.take + 1 + Math.floor(Math.random() * (takes.length - 1))) % takes.length;
    this.voices.play(takes[history.take], {
      at: now + delaySeconds + Math.random() * .03,
      gain: decibelsToGain(cue.db - cue.soft * (1 - clamp(intensity2, 0, 1)) + this.place.db),
      prio: cue.prio,
      to: this.mixer.crowd,
      pan: clamp(sourceX / 40, -.25, .25),
      rate: Math.pow(2, (Math.random() - .5) * 2 * cue.cents / 1200)
    });
  }
  marvel(durationSeconds, intensity2) {
    this.react("gasp", .5 + .5 * intensity2, 0, .02);
    this.awed = intensity2;
    this.down = this.ctx.currentTime + durationSeconds;
  }
  stunned(resumeTime, sourceX) {
    this.holdHands();
    this.last.delete("roar");
    this.react("ohh", 1, sourceX, .06);
    this.react("roar", 1, sourceX, resumeTime - this.ctx.currentTime);
  }
  celebrate(intensity2) {
    const now = this.ctx.currentTime;
    for (let index16 = 0; index16 < 1 + Math.round(intensity2 * 3); index16++) {
      this.solo("fingers", now + .25 + Math.random() * 1.6, .5 + .5 * Math.random());
    }
  }
  solo(cueId, startTime, intensity2) {
    const cue = this.kit.sounds.get(cueId);
    const takes = cue.takes[0];
    if (this.place) {
      return this.voices.play(takes[Math.floor(Math.random() * takes.length)], {
        at: startTime,
        gain: decibelsToGain(cue.db - cue.soft * (1 - intensity2) + this.place.db),
        prio: cue.prio,
        to: this.mixer.crowd,
        pan: (Math.random() - .5) * 1.5,
        rate: Math.pow(2, (Math.random() - .5) * 2 * cue.cents / 1200)
      });
    }
    return null;
  }
  lightsOut() {
    this.holdHands();
    this.react("gasp", 1, 0, .02);
    this.hold = 1;
    this.back = 1 / 0;
    this.push = Math.max(this.push, .5);
  }
  release(resumeTime) {
    this.back = resumeTime;
  }
  get waits() {
    return this.back < 1 / 0;
  }
  lightsOn() {
    this.holdHands();
    this.hold = 0;
    this.back = 1 / 0;
  }
  holdHands() {
    for (const item26 of this.due.splice(0)) {
      if (item26.at > this.ctx.currentTime) {
        this.voices.stop(item26.v, .005);
      }
    }
  }
  beat(beatTime, beatIndex, musicMode) {
    if (!this.place || musicMode === "dark" || this.hold && beatTime < this.back - .01) {
      return;
    }
    const energy = this.energy;
    const clapEveryBeat = musicMode === "hard" || energy > .88;
    if (energy < .6 && musicMode !== "hard" || !clapEveryBeat && !(beatIndex & 1)) {
      return;
    }
    const startTime = beatTime - clapLeadSeconds + .008 + Math.random() * .012;
    const clapVoice = this.solo("claps", startTime, clamp(.3 + (energy - .6) * 1.5, .3, 1));
    this.due = this.due.filter(item26 => item26.at > this.ctx.currentTime);
    if (clapVoice) {
      this.due.push({
        v: clapVoice,
        at: startTime
      });
    }
  }
  update(deltaSeconds, hype, state, paused) {
    if (!this.place) {
      return;
    }
    if (paused) {
      deltaSeconds = 0;
    }
    const secondsToReturn = this.back - this.ctx.currentTime;
    if (secondsToReturn < crowdReturnSeconds) {
      this.hold = 0;
      this.back = 1 / 0;
      this.last.delete("roar");
      this.react("roar", 1, 0, Math.max(0, secondsToReturn));
      this.push = 1;
    }
    this.push *= Math.exp(-deltaSeconds / 1.7);
    let targetTension = 0;
    if (state) {
      const athlete = state.ball.owner >= 0 ? state.athletes[state.ball.owner] : null;
      if (state.ball.mode === ballModes.Shot) {
        targetTension = .8;
      } else {
        if (athlete && Math.hypot(athlete.vx, athlete.vz) > 4 && Math.abs(athlete.x) > 6) {
          targetTension = .55;
        }
      }
    }
    this.tension += (targetTension - this.tension) * (1 - Math.exp(-deltaSeconds / .25));
    this.energy += (clamp(hype + this.push * .55, 0, 1) - this.energy) * (1 - Math.exp(-deltaSeconds / .35));
    const inAweWindow = this.ctx.currentTime < this.down;
    this.awe += ((inAweWindow ? this.awed : 0) - this.awe) * (1 - Math.exp(-deltaSeconds / (inAweWindow ? .09 : .03)));
    const energy = this.energy;
    const hushGain = (1 - this.hold * .97) * (1 - .86 * this.awe);
    const tensionGain = 1 - .35 * this.tension;
    this.level("murmur", decibelsToGain(-11.5) * (.65 + .5 * energy) * (1 - .7 * smoothStepGain(.45, .95, energy)) * tensionGain * hushGain);
    this.level("low", decibelsToGain(-13) * smoothStepGain(.18, .62, energy) * (1 - .4 * smoothStepGain(.75, 1, energy)) * tensionGain * hushGain);
    this.level("high", decibelsToGain(-9) * smoothStepGain(.55, 1, energy) * hushGain);
    this.mixer.tone(this.mixer.crowd, this.place.fc * (.55 + .45 * energy) * (1 - .75 * this.hold), .15);
    this.calls -= deltaSeconds * (.02 + .3 * smoothStepGain(.4, 1, energy)) * hushGain;
    if (this.calls < 0) {
      this.calls = .6 + Math.random();
      this.solo("fingers", this.ctx.currentTime, .25 + .6 * energy);
    }
  }
  level(loopId, targetGain) {
    targetGain *= decibelsToGain(this.place.db);
    let loopState = this.loops[loopId];
    if (!loopState) {
      const value4 = this.voices.play(crowdBedKeys[loopId], {
        gain: .001,
        to: this.mixer.crowd,
        prio: 3,
        loop: true
      });
      if (!value4) {
        return;
      }
      loopState = this.loops[loopId] = {
        v: value4,
        g: .001
      };
    }
    if (!(Math.abs(targetGain - loopState.g) < .002 && targetGain > .002 == loopState.g > .002)) {
      smoothParameter(loopState.v.g.gain, targetGain, this.ctx.currentTime, this.hold || this.awe > .1 ? .07 : targetGain > loopState.g ? .16 : .45);
      loopState.g = targetGain;
    }
  }
}

export { CrowdMixer }
