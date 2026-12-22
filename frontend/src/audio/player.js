// Court and athlete sound recipes, cues and mixer events. See issues 082, 086.

import { athleteActions, athleteCount, ballModes, courtDimensions } from '../catalog/rules.js'
import { buildCommonCourtCueKit, buildCourtMaterialCueKit, buildTunedCueKit, humKey } from './kits.js'
import { clamp } from '../match/math.js'
import { decibelsToGain } from './synthesis.js'
import { brokenAnkles, dunkDecisionTime, dunks, knockedDown, tricks } from '../catalog/moves.js'
import { tuningShoot, tuningSlow } from '../match/attributes.js'
import { specialKinds } from '../catalog/lookups.js'
import { specialActive } from '../match/context.js'

const footstepActions = new Set([athleteActions.None, athleteActions.Trick, athleteActions.Pass, athleteActions.Catch, athleteActions.Stumble, athleteActions.Fumble]);
// Supply six slot-specific effort playback rates when the roster has no voice rate for that athlete, falling back to unity outside the table.
const defaultAthleteVoiceRates = [.86, 1.02, .94, .9, 1.08, .98];
const songCueBoostDb = {
  bounce: 2,
  rim: 2.5,
  board: 2.5,
  net: 2.5
};
// Use animation beats in place of inferred steps and falls, gate takes by start time, route impacts by listener distance and play effort cues on the voice bus at each athlete's rate.
class CourtCuePlayer {
  constructor(context, bank, mixer, voices, crowd, musicHooks) {
    this.ctx = context;
    this.bank = bank;
    this.mixer = mixer;
    this.voices = voices;
    this.crowd = crowd;
    this.music = musicHooks;
  }
  common = buildCommonCourtCueKit();
  court = null;
  tones = null;
  tuning = null;
  other = null;
  last = new Map();
  lx = 0;
  lz = 0;
  cast = defaultAthleteVoiceRates;
  stride = new Float32Array(athleteCount);
  great = 0;
  stake = 0;
  breathless = 0;
  sinceSlam = 9;
  cracked = new Set();
  clock = 0;
  hum = null;
  passSpeed = 10;
  shown = false;
  fury = 0;
  setCourt(courtId, tuning) {
    this.court = courtId ? buildCourtMaterialCueKit(courtId) : null;
    this.tuning = tuning;
    this.other = null;
    this.tones = tuning ? buildTunedCueKit(tuning) : null;
    if (this.court) {
      this.bank.keep("court", courtId, this.court.jobs, 85, 2);
      this.bank.request("common", this.common.jobs, 80);
    }
    if (this.tones) {
      this.bank.keep("tones", courtId, this.tones.jobs, 70, 1);
    }
    this.quiet();
    this.clock = 0;
  }
  tune(tuning) {
    if (!(!this.court || tuning === this.tuning)) {
      this.other = {
        tuning,
        tones: buildTunedCueKit(tuning)
      };
      this.bank.keep("tones", `${tuning.tonic} ${tuning.scale.join()}`, this.other.tones.jobs, 70, 2);
    }
  }
  side;
  listen(listenerX, listenerZ, projectSide) {
    this.lx = listenerX;
    this.lz = listenerZ;
    this.side = projectSide;
  }
  hit(cueId, options2 = {}) {
    const cue = this.court?.sounds.get(cueId) ?? this.tones?.sounds.get(cueId) ?? this.common.sounds.get(cueId);
    if (cue) {
      this.fire(cueId, cue, options2);
    }
  }
  fire(cueId, cue, options2) {
    const now = this.ctx.currentTime;
    const startTime = now + (options2.in ?? 0);
    const intensity2 = clamp(options2.v ?? 1, 0, 1);
    let history = this.last.get(cueId);
    if (!history) {
      this.last.set(cueId, history = {
        t: -9,
        take: -1
      });
    }
    if (startTime - history.t < cue.gap && startTime >= history.t) {
      return;
    }
    history.t = startTime;
    const takes = cue.takes[Math.min(cue.takes.length - 1, Math.floor(intensity2 * cue.takes.length))];
    let takeIndex = Math.floor(Math.random() * takes.length);
    if (takeIndex === history.take && takes.length > 1) {
      takeIndex = (takeIndex + 1) % takes.length;
    }
    history.take = takeIndex;
    const offsetX = (options2.x ?? this.lx) - this.lx;
    const offsetZ = (options2.z ?? this.lz) - this.lz;
    const distance = Math.hypot(offsetX, offsetZ * .7);
    const recordDuckDb = this.tuning?.real ? songCueBoostDb[cueId] : 0;
    if (recordDuckDb) {
      this.mixer.yield(recordDuckDb, startTime);
    }
    const gainDb = cue.db - cue.soft * (1 - intensity2) + (Math.random() - .5) * cue.vary + (options2.db ?? 0) - 20 * Math.log10(1 + distance / 9);
    this.voices.play(takes[takeIndex], {
      at: startTime,
      gain: decibelsToGain(gainDb),
      prio: cue.prio,
      pan: options2.x === undefined ? 0 : clamp(this.side ? .7 * this.side(options2.x, options2.z ?? this.lz) : offsetX / 10, -.8, .8),
      rate: (options2.rate ?? 1) * Math.pow(2, (Math.random() - .5) * 2 * cue.cents / 1200),
      to: options2.to ?? this.mixer.zones[distance < 6 ? 0 : distance < 13 ? 1 : 2]
    });
  }
  breath(effortCue, athleteIndex, options2) {
    this.hit(effortCue, {
      ...options2,
      rate: this.cast[athleteIndex] ?? defaultAthleteVoiceRates[athleteIndex] ?? 1,
      to: this.mixer.voice
    });
  }
  stop(tapeStop, sourceX) {
    const resumeTime = this.music.drop(tapeStop);
    if (resumeTime) {
      this.crowd.stunned(resumeTime, sourceX);
    }
    return resumeTime > 0;
  }
  onEvent(event, isStale) {
    const position = {
      x: event.x,
      z: event.z
    };
    const {
      v: value4,
      k: eventCode2
    } = event;
    const crowd = this.crowd;
    switch (event.type) {
      case "dribble":
        this.hit("bounce", {
          ...position,
          v: Math.min(1, .15 + .6 * value4 + .3 * this.fury),
          db: -4 + 4 * this.fury,
          rate: 1 - .07 * this.fury
        });
        break;
      case "bounce":
        this.hit("bounce", {
          ...position,
          v: clamp(value4 / 8, .05, 1)
        });
        break;
      case "fence":
        this.hit("fence", {
          ...position,
          v: clamp(value4 / 11, .1, 1)
        });
        break;
      case "rim":
        this.hit("rim", {
          ...position,
          v: clamp(value4 / 8, .06, 1)
        });
        if (value4 > 5 && !isStale) {
          crowd.lift(.12);
        }
        break;
      case "board":
        this.hit("board", {
          ...position,
          v: clamp(value4 / 9, .1, 1)
        });
        break;
      case "net":
        this.hit("net", {
          ...position,
          v: clamp(value4 / 8, .2, 1)
        });
        break;
      case "step":
        this.hit("step", {
          ...position,
          v: value4
        });
        break;
      case "squeak":
        this.hit("squeak", {
          ...position,
          v: value4
        });
        break;
      case "trick":
        {
          const athlete = tricks[eventCode2];
          const turbo = athlete.turbo;
          const maxValue = Math.max(1, value4);
          this.fury = clamp((maxValue - 2) / 4, 0, 1);
          this.hit(turbo ? "swing" : "swipe", {
            ...position,
            v: .45 + .1 * maxValue,
            rate: Math.pow(2, Math.min(9, maxValue - 1) / 14)
          });
          if (eventCode2 >= 11) {
            this.hit("swing", {
              ...position,
              v: .7,
              in: .16,
              rate: 1.3
            });
          }
          this.hit("cloth", {
            ...position,
            v: .5
          });
          if (maxValue >= 2 && this.tuning) {
            this.hit(`spark${Math.min(this.tuning.scale.length - 1, maxValue - 2)}`, {
              ...position,
              v: Math.min(1, .45 + maxValue * .09),
              in: .05
            });
          }
          if (!isStale) {
            crowd.lift(.05 + .035 * maxValue);
            if (maxValue >= 3) {
              crowd.react("ooh", Math.min(1, maxValue / 7), position.x);
            }
          }
          break;
        }
      case "ankles":
        {
          const value5 = !isStale && this.stop(true, position.x);
          const db = value5 ? -4 : 0;
          this.hit("scratch", {
            ...position,
            v: value4,
            db
          });
          this.hit("squeak", {
            ...position,
            v: 1,
            db: 5 + db
          });
          if (!this.shown) {
            this.lands(event.b, event.x, event.z, value4, brokenAnkles.downAt);
          }
          if (!value5) {
            this.mixer.duck(7, .34, .3);
          }
          if (!isStale) {
            if (!value5) {
              crowd.react("ooh", 1, position.x, .12);
            }
            crowd.lift(.45);
          }
          break;
        }
      case "stumble":
        this.hit("squeak", {
          ...position,
          v: .9,
          db: 4
        });
        this.hit("scratch", {
          ...position,
          v: .3,
          rate: 1.1 + .5 * Math.random(),
          db: -9
        });
        if (!isStale) {
          crowd.react("ooh", .35 + .4 * value4, position.x);
          crowd.lift(.14);
        }
        break;
      case "shoot":
      case "layup":
        this.stake = event.type === "shoot" ? value4 : 0;
        this.hit("cloth", {
          ...position,
          v: .4
        });
        if (event.type === "layup") {
          this.hit("swipe", {
            ...position,
            v: .5,
            rate: .9
          });
        }
        break;
      case "release":
        this.hit("tap", {
          ...position,
          db: -7
        });
        if (eventCode2 === 0) {
          this.hit("perfect", {
            ...position,
            v: 1
          });
        }
        this.breathless = !isStale && this.stake >= tuningShoot.winner ? 1 : 0;
        break;
      case "dunkStart":
        this.rise(event, isStale);
        if (!isStale) {
          crowd.lift(.18 + .06 * dunks[eventCode2].tier);
        }
        break;
      case "dunk":
        this.great = dunks[eventCode2].tier;
        this.slam(event, 0, isStale);
        if (this.great >= 5) {
          this.hit("crack", {
            ...position,
            in: .02
          });
          this.cracked.add(Math.sign(event.x));
        }
        break;
      case "oop":
        this.great = 4;
        this.slam(event, .12, isStale);
        break;
      case "dunkMiss":
        this.hit("clang", position);
        this.breath("hit", event.a, position);
        this.mixer.duck(4, .1, .2);
        if (!isStale) {
          crowd.react("aww", 1, position.x, .15);
          crowd.drop(.2);
        }
        break;
      case "pass":
      case "lob":
        this.passSpeed = value4 || 10;
        this.hit("tap", {
          ...position,
          db: -5
        });
        this.hit(event.type === "lob" ? "float" : "whip", {
          ...position,
          v: clamp(value4 / 16, .3, 1)
        });
        if (event.type === "pass" && value4 > 14.5) {
          this.hit("float", {
            ...position,
            v: 1,
            in: .06,
            rate: 1.15,
            db: 4
          });
        }
        if (event.type === "lob" && !isStale) {
          crowd.marvel(.5, .4);
        }
        break;
      case "catch":
        this.hit("palms", {
          ...position,
          v: clamp(this.passSpeed / 16, .3, 1),
          db: this.passSpeed > 14.5 ? 3 : 0
        });
        if (this.passSpeed > 14.5) {
          this.hit("slap", {
            ...position,
            v: .7,
            db: -4,
            in: .012,
            rate: .85
          });
        }
        break;
      case "pickup":
        this.hit("palms", {
          ...position,
          v: .3
        });
        break;
      case "rebound":
        this.hit("palms", {
          ...position,
          v: .75,
          db: 2
        });
        if (eventCode2 === 1 && !isStale) {
          crowd.lift(.12);
        }
        break;
      case "pump":
        this.hit("cloth", {
          ...position,
          v: .8,
          db: 3
        });
        this.hit("squeak", {
          ...position,
          v: .4
        });
        break;
      case "dive":
        this.hit("slide", position);
        this.hit("fall", {
          ...position,
          v: .5,
          in: .16,
          db: -5
        });
        this.breath("hit", event.a, position);
        break;
      case "steal":
      case "intercept":
        this.hit("snatch", position);
        this.mixer.duck(3, .08, .18);
        if (!isStale) {
          crowd.react("roar", .35, position.x, .08);
          crowd.lift(.24);
        }
        break;
      case "stealMiss":
        this.hit("swipe", {
          ...position,
          v: .4,
          rate: 1.15
        });
        break;
      case "shove":
        this.hit(event.b >= 0 ? "shove" : "swing", {
          ...position,
          v: .7
        });
        this.breath("hit", event.a, position);
        break;
      case "knocked":
        this.hit("shove", {
          ...position,
          v: value4
        });
        this.breath("hit", event.b, {
          ...position,
          in: .05
        });
        if (!this.shown) {
          this.lands(event.b, event.x, event.z, value4, knockedDown.downAt);
        }
        break;
      case "block":
        this.hit("swat", {
          ...position,
          v: value4
        });
        if (eventCode2 === 1) {
          this.hit("shove", {
            ...position,
            v: 1,
            db: 3,
            rate: .8
          });
          this.hit("rise", {
            ...position,
            v: .1,
            rate: 1.4,
            db: 2
          });
          this.breath("hit", event.a, position);
        }
        this.mixer.duck(eventCode2 === 1 ? 9 : 6, eventCode2 === 1 ? .3 : .14, .25);
        if (!isStale) {
          if (eventCode2 !== 1 || !this.stop(false, position.x)) {
            crowd.react(value4 > .5 ? "roar" : "ooh", eventCode2 === 1 ? 1 : .45 + .4 * value4, position.x, .07);
          }
          crowd.lift(eventCode2 === 1 ? .5 : .35);
          if (eventCode2 === 1) {
            crowd.celebrate(.8);
          }
        }
        break;
      case "win":
        {
          const value6 = eventCode2 === 0 ? 1 : -1;
          if (this.sinceSlam < .4 && this.great >= (this.cracked.has(value6) ? 4 : 5)) {
            this.hit("shatter", {
              x: value6 * courtDimensions.hoopX,
              z: 0,
              in: .02
            });
          }
          this.cracked.clear();
          if (!isStale) {
            this.flow(event);
          }
          break;
        }
      case "poster":
        this.breath("hurt", event.b, position);
        this.hit("shove", {
          ...position,
          v: 1
        });
        if (!isStale) {
          if (!this.stop(false, position.x)) {
            crowd.react("roar", 1, position.x, .1);
          }
          crowd.lift(.3);
        }
        break;
      case "jump":
        this.hit("cloth", {
          ...position,
          v: .3 + .4 * value4
        });
        if (Math.random() < .3 + .5 * value4) {
          this.breath("up", event.a, {
            ...position,
            v: value4
          });
        }
        break;
      case "land":
        this.hit("step", {
          ...position,
          v: .6 + .4 * value4,
          db: 5
        });
        if (this.great >= 4 && this.sinceSlam < 1.6 && value4 > .5) {
          this.hit("shove", {
            ...position,
            v: 1,
            rate: .62,
            db: 4
          });
        } else {
          if (value4 > .6) {
            this.hit("squeak", {
              ...position,
              v: value4 * .7
            });
          }
        }
        break;
      case "tip":
        this.cracked.clear();
        this.hit("palms", {
          ...position,
          v: .8
        });
        if (!isStale) {
          crowd.react("roar", .3, 0);
        }
        break;
      case "callBall":
        this.hit("tap", {
          ...position,
          v: 1,
          db: -1
        });
        this.hit("tap", {
          ...position,
          v: 1,
          in: .15,
          db: -2
        });
        break;
      case "emote":
        if (!isStale) {
          crowd.react("ooh", .3, position.x);
        }
        break;
      default:
        if (!isStale) {
          this.flow(event);
        }
    }
  }
  onBeat(animationBeat, isLocalAthlete) {
    this.shown = true;
    const position = {
      x: animationBeat.x,
      z: animationBeat.z
    };
    switch (animationBeat.type) {
      case "foot":
        this.hit("step", {
          ...position,
          v: animationBeat.v
        });
        break;
      case "skid":
        if (Math.random() < .3 + .7 * animationBeat.v) {
          this.hit("squeak", {
            ...position,
            v: .25 + .75 * animationBeat.v,
            db: -3 + 4 * animationBeat.v
          });
        }
        break;
      case "slap":
        this.hit("slap", {
          ...position,
          v: animationBeat.v
        });
        break;
      case "down":
        this.lands(animationBeat.a, animationBeat.x, animationBeat.z, animationBeat.v, 0);
        break;
      case "dash":
        if (isLocalAthlete) {
          this.hit("dash", {
            ...position,
            v: animationBeat.v
          });
          this.hit("squeak", {
            ...position,
            v: .3 + .4 * animationBeat.v,
            db: -2
          });
        }
        break;
    }
  }
  lands(athleteIndex, x, z, intensity2, delaySeconds) {
    this.hit("fall", {
      x,
      z,
      v: intensity2,
      in: delaySeconds,
      db: 1
    });
    if (intensity2 > .6) {
      this.hit("shove", {
        x,
        z,
        v: .5,
        in: delaySeconds,
        rate: .7,
        db: -7
      });
    }
    this.breath("hurt", athleteIndex, {
      x,
      z,
      in: delaySeconds + .02
    });
  }
  flow(event) {
    const {
      v: value4,
      k: teamIndex
    } = event;
    const crowd = this.crowd;
    switch (event.type) {
      case "score":
        this.music.stab(value4 >= 2 ? 1.25 : .95);
        crowd.react("roar", clamp(.3 + .14 * value4 + .35 * crowd.energy, 0, 1), teamIndex === 0 ? 8 : -8, .1);
        crowd.lift(.1 + .07 * value4);
        break;
      case "miss":
        if (this.breathless) {
          crowd.react("aww", 1, event.x, .1);
        } else {
          if (Math.random() < .35 + .5 * crowd.energy) {
            crowd.react("aww", .3 + .6 * crowd.energy, event.x, .12);
          }
        }
        this.breathless = 0;
        break;
      case "turnover":
        crowd.drop(.08);
        break;
      case "shotClock":
        this.hit("buzzer");
        crowd.react("aww", .7, 0, .2);
        break;
      case "chargeBank":
        if (value4 > .02) {
          this.hit("bank", {
            v: clamp(value4 * 2.5, .1, 1),
            in: .18
          });
        }
        break;
      case "voltFull":
        this.hit("charged");
        this.mixer.duck(3, .2, .4);
        break;
      case "heat":
        this.hit("charged", {
          x: event.x,
          z: event.z,
          rate: 1.5,
          db: -10
        });
        break;
      case "lightsOut":
        this.hit("lightsOff");
        this.hush();
        break;
      case "lightsOn":
        this.hit("lightsBack");
        if (!crowd.waits) {
          crowd.react("roar", value4 ? .85 : .55, 0, .25);
        }
        break;
      case "special":
        this.hit(`special${value4}`);
        this.hush();
        this.mixer.duck(9, value4 === specialKinds.Quake ? .7 : .35, .5);
        crowd.react(value4 === specialKinds.Freeze || value4 === specialKinds.Quake ? "gasp" : "roar", .9, 0, .12);
        crowd.lift(.35);
        break;
      case "specialEnd":
        this.hit(value4 === specialKinds.Freeze ? "thaw" : "spent", {
          v: event.a >= 0 ? 1 : .2
        });
        if (event.a >= 0) {
          crowd.react("roar", .85, 0, .2);
        }
        break;
      case "pick":
        this.hit(`load${value4}`);
        break;
      case "gamePoint":
        this.hit("gamePoint");
        if (this.tuning?.real) {
          this.mixer.duck(3, .3, .2);
        } else {
          this.mixer.duck(6, .5, .6);
        }
        crowd.react("ooh", 1, 0, .3);
        break;
      case "win":
        this.hit("finale");
        this.quiet();
        this.mixer.duck(10, 1.6, this.tuning?.real ? .2 : 1.4);
        crowd.react("roar", 1, 0, .5);
        crowd.lift(1);
        break;
    }
  }
  rise(event, isStale) {
    const dunk = dunks[event.k];
    const tiersAboveThree = dunk.tier - 3;
    const riseSeconds = dunk.contact - dunkDecisionTime + (dunk.tier >= 5 ? .06 : 0);
    const takeDurations = [.32, .6, .98, 1.5];
    const durationIndex = riseSeconds < .45 ? 0 : riseSeconds < .8 ? 1 : riseSeconds < 1.2 ? 2 : 3;
    this.hit("rise", {
      x: event.x,
      z: event.z,
      v: (durationIndex + .5) / 4,
      rate: takeDurations[durationIndex] / riseSeconds,
      db: tiersAboveThree > 0 ? 4 + 4 * tiersAboveThree : tiersAboveThree
    });
    this.breath("up", event.a, {
      x: event.x,
      z: event.z,
      v: .4 + .12 * dunk.tier
    });
    if (!(tiersAboveThree <= 0)) {
      this.mixer.duck(6 * tiersAboveThree + 3, riseSeconds - .06, .08, .07);
      if (!isStale) {
        this.crowd.marvel(riseSeconds - .02, .45 + .27 * tiersAboveThree);
      }
    }
  }
  slam(event, intensityBonus, isStale) {
    this.sinceSlam = 0;
    const position = {
      x: event.x,
      z: event.z
    };
    const intensity2 = clamp(event.v + intensityBonus, .2, 1);
    const crowd = this.crowd;
    this.hit("slam", {
      ...position,
      v: intensity2
    });
    this.hit("net", {
      ...position,
      v: 1,
      in: .02
    });
    this.breath("hit", event.a, position);
    this.mixer.duck(4 + 5 * intensity2, .16 + .12 * intensity2, .3);
    if (!isStale) {
      if (this.great < 4 || !this.stop(false, position.x)) {
        crowd.react("roar", .5 + .5 * intensity2, position.x, .06);
      }
      crowd.lift(.35 + .4 * intensity2);
      if (intensity2 > .6) {
        crowd.celebrate(intensity2);
      }
    }
  }
  update(deltaSeconds, state, pace, paused) {
    const now = this.ctx.currentTime;
    if (!paused) {
      this.sinceSlam += deltaSeconds * pace;
      this.fury = Math.max(0, this.fury - .7 * deltaSeconds * pace);
    }
    if (!paused && !this.shown) {
      for (let index16 = 0; index16 < athleteCount; index16++) {
        const athlete = state.athletes[index16];
        const distance = Math.hypot(athlete.vx, athlete.vz);
        if (athlete.y > .05 || distance < 1.1 || !footstepActions.has(athlete.act)) {
          this.stride[index16] = Math.min(this.stride[index16], .5);
          continue;
        }
        this.stride[index16] += distance * deltaSeconds * pace / (.42 + .17 * distance);
        if (this.stride[index16] >= 1) {
          this.stride[index16] %= 1;
          this.hit("step", {
            x: athlete.x,
            z: athlete.z,
            v: clamp((distance - 1) / 6, .05, .9),
            db: athlete.sprinting ? 1 : -2
          });
        }
      }
    }
    if (this.breathless === 1 && !paused && state.ball.mode === ballModes.Shot) {
      const value4 = state.ball.dur - state.ball.t;
      const value5 = value4 + (value4 > tuningSlow.breath ? tuningSlow.breath * (1 / tuningSlow.scale - 1) : 0);
      const items = [.32, .6, .98, 1.5];
      const value6 = value5 < .8 ? 1 : value5 < 1.2 ? 2 : 3;
      this.breathless = 2;
      this.hit("rise", {
        x: state.ball.x,
        z: state.ball.z,
        v: (value6 + .5) / 4,
        rate: items[value6] / value5,
        db: 5
      });
      this.mixer.duck(12, value5 - .04, .1, .12);
      this.crowd.marvel(value5, .95);
    }
    const shotClockSeconds = state.shotClock;
    if (shotClockSeconds > 0 && shotClockSeconds <= 5 && !paused) {
      const clock = shotClockSeconds <= 2 ? Math.ceil(shotClockSeconds * 2) / 2 : Math.ceil(shotClockSeconds);
      if (clock !== this.clock) {
        this.clock = clock;
        this.hit("tick", {
          v: 1 - (shotClockSeconds - 1) / 5
        });
      }
    } else {
      this.clock = 0;
    }
    const shouldHum = !specialActive(state) && state.winner < 0 && (state.volt[0] >= 1 || state.volt[1] >= 1);
    if (this.other && this.bank.progress(this.other.tones.jobs) === 1) {
      ({
        tuning: this.tuning,
        tones: this.tones
      } = this.other);
      this.other = null;
    }
    if (shouldHum && !this.hum && this.tuning) {
      this.hum = this.voices.play(humKey(this.tuning), {
        gain: decibelsToGain(-15),
        to: this.mixer.zones[0],
        prio: 3,
        loop: true,
        fadeIn: .8,
        at: now + .5
      });
    } else {
      if (!shouldHum && this.hum) {
        this.hush();
      }
    }
  }
  hush() {
    if (this.hum) {
      this.voices.stop(this.hum, .03);
    }
    this.hum = null;
  }
  quiet() {
    this.hush();
    this.stride.fill(0);
  }
}

export { CourtCuePlayer }
