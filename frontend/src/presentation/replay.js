// Replay buffers, candidate choice and event filtering. See issues 094.

import { copyState } from '../match/state.js'
import { interpolateState } from '../online/client/interpolate.js'
import { lerp, saturate, smoothstep } from '../match/math.js'
import { alleyOops, dunks } from '../catalog/moves.js'
import { ballModes, matchPhases } from '../catalog/rules.js'

// Space snapshots by at least 90% of a 1/60 second frame and allow a full frame of slack when choosing a tape.
const replayStep = 1 / 60;
// Keep up to 300 state samples in the live ring before overwriting the oldest slot.
const replayCapacity = 300;
// Reserve 180 separate sample slots so a saved highlight can survive a wrap of the live ring.
const savedCapacity = 180;
// Timestamp events even between snapshots and include only events after the previous playhead through the current one so adjacent frames never repeat a cue.
class ReplayTape {
  constructor(sampleCapacity = replayCapacity) {
    this.frames = sampleCapacity;
    this.at = new Float64Array(sampleCapacity);
  }
  states = [];
  at;
  events = [];
  head = 0;
  count = 0;
  real = 0;
  next = 0;
  last = 0;
  get now() {
    return this.last;
  }
  get start() {
    if (this.count) {
      return this.at[this.first];
    }
    return this.last;
  }
  get first() {
    return (this.head - this.count + this.frames) % this.frames;
  }
  push(dt, state, events) {
    this.real += dt;
    this.last = Math.max(this.last, state.time);
    for (const event of events) {
      this.events.push({
        t: this.last,
        e: event
      });
    }
    if (!(this.real < this.next)) {
      for (this.next = this.real + replayStep * .9, this.put(this.last, state); this.events.length && this.events[0].t < this.start;) {
        this.events.shift();
      }
    }
  }
  put(time, state) {
    this.states[this.head] = copyState(state, this.states[this.head]);
    this.at[this.head] = this.last = time;
    this.head = (this.head + 1) % this.frames;
    this.count = Math.min(this.frames, this.count + 1);
  }
  take(source, from, to) {
    const afterTime = this.count ? this.last : from - replayStep;
    const nextOffset = source.start > afterTime ? 0 : source.index(afterTime) + 1;
    const sourceSlot = (source.first + nextOffset) % source.frames;
    if (!(nextOffset >= source.count || source.at[sourceSlot] > to)) {
      for (const event of source.events) {
        if (event.t > afterTime && event.t <= source.at[sourceSlot]) {
          this.events.push(event);
        }
      }
      this.put(source.at[sourceSlot], source.states[sourceSlot]);
    }
  }
  clear() {
    this.count = this.last = 0;
    this.events.length = 0;
  }
  find(types) {
    for (let index16 = this.events.length - 1; index16 >= 0; index16--) {
      if (types.includes(this.events[index16].e.type)) {
        return this.events[index16];
      }
    }
    return null;
  }
  index(time) {
    let lowOffset = 0;
    let highOffset = this.count - 1;
    for (; lowOffset < highOffset;) {
      const value4 = lowOffset + highOffset + 1 >> 1;
      if (this.at[(this.first + value4) % this.frames] <= time) {
        lowOffset = value4;
      } else {
        highOffset = value4 - 1;
      }
    }
    return lowOffset;
  }
  sample(time, target) {
    if (!this.count) {
      return;
    }
    const lowerOffset = this.index(time);
    const lowerSlot = (this.first + lowerOffset) % this.frames;
    const upperSlot = (this.first + Math.min(lowerOffset + 1, this.count - 1)) % this.frames;
    const spanSeconds = this.at[upperSlot] - this.at[lowerSlot];
    interpolateState(this.states[lowerSlot], this.states[upperSlot], spanSeconds > 0 ? saturate((time - this.at[lowerSlot]) / spanSeconds) : 0, target);
  }
  between(from, to, output) {
    output.length = 0;
    for (const event of this.events) {
      if (event.t > from && event.t <= to) {
        output.push(event.e);
      }
    }
    return output;
  }
}
// Ease playback from 1.15× to 0.22× over the interval from 280 to 30 ms before the highlight, then from 0.22× to 0.85× between 100 and 420 ms afterward.
const replayPace = secondsFromMoment => secondsFromMoment < 0 ? lerp(1.15, .22, smoothstep(-.28, -.03, secondsFromMoment)) : lerp(.22, .85, smoothstep(.1, .42, secondsFromMoment));
// Store cooldowns of 100, 60 and 20 seconds in order of increasing highlight size.
const cooldowns = [100, 60, 20];
// Return the cooldown that elapsed tape time must exceed, dropping from 100 seconds to 60 at size 4 and to 20 at size 5.
const replayCooldown = size => cooldowns[size >= 5 ? 2 : size >= 4 ? 1 : 0];
// Only a moment less than 25 seconds old can trigger a replay on a later score or keep a smaller candidate from replacing it.
const highlightLifetime = 25;
const minimumHighlightSize = .6;
// Place the highlight moment 220 ms after the ankle break so slow motion follows the defender's reaction.
const stumbleOffset = .22;
// Schedule a retained moment 850 ms after a qualifying score unless an inbound pass brings the start forward.
const retainedDelay = .85;
// Allow the remaining dunk animation plus 620 ms after contact, with a minimum tail of 1.2 seconds.
const finishTail = finish => Math.max(1.2, finish.dur - finish.contact + .62);
// Give eligible dunks, alley-oops and posters a playback delay and flag blocks with k = 1 or ankle breaks with a known initiator and intensity of at least 0.6 for a later score.
function highlightFor(event, liveView) {
  const participants = {
    star: event.a,
    other: event.b
  };
  switch (event.type) {
    case "dunk":
      {
        const dunk = dunks[event.k];
        if (dunk && dunk.tier >= 4) {
          return {
            what: "dunk",
            ...participants,
            before: dunk.contact + (dunk.tier === 5 ? .18 : 0),
            after: finishTail(dunk),
            wait: finishTail(dunk) + .33,
            size: dunk.tier
          };
        }
        return null;
      }
    case "oop":
      if (event.v > .8) {
        return {
          what: "oop",
          ...participants,
          before: (alleyOops[event.k]?.contact ?? .9) + .48,
          after: 1.12,
          wait: 1.25,
          size: 3.5
        };
      }
      return null;
    case "poster":
      if (liveView.lightsTeam >= 0 && (liveView.athletes[event.a].big ?? 0) < .5) {
        return null;
      }
      return {
        what: "poster",
        ...participants,
        before: 1.05,
        after: 1.05,
        wait: 1.25,
        size: 3
      };
    case "ankles":
      if (event.v >= minimumHighlightSize && event.a >= 0) {
        return {
          what: "ankles",
          ...participants,
          before: 1.1,
          after: 1.05,
          wait: 0,
          size: 1 + event.v
        };
      }
      return null;
    case "block":
      if (event.k === 1) {
        return {
          what: "block",
          ...participants,
          before: 1,
          after: 1,
          wait: 0,
          size: 2
        };
      }
      return null;
    default:
      return null;
  }
}
// Select wins from the latest score before checking ordinary eligibility, rank other plays by size and copy up to one sample per push so a retained play can outlast the rolling tape.
class HighlightDirector {
  tape = new ReplayTape();
  next = null;
  kept = null;
  aside = new ReplayTape(savedCapacity);
  last = -1 / 0;
  push(dt, state, events, eligible) {
    this.tape.push(dt, state, events);
    for (const event of events) {
      this.note(event, state, eligible);
    }
    const retained = this.kept;
    if (retained) {
      this.aside.take(this.tape, retained.moment - retained.before, retained.moment + retained.after);
    }
    if (this.next && this.next.what !== "win" && state.phase === matchPhases.Inbound && state.ball.mode === ballModes.Pass) {
      this.next.at = Math.min(this.next.at, this.tape.now);
    }
    if (this.next && this.next.what !== "win" && state.phase === matchPhases.Live && this.tape.now > this.next.moment + .5) {
      this.next = null;
    }
  }
  note(event, state, eligible) {
    const {
      now: tapeTime
    } = this.tape;
    const scheduled = this.next;
    if (event.type === "win") {
      this.next = this.won();
      return;
    }
    if (scheduled?.what === "win" || !eligible) {
      return;
    }
    if (scheduled && event.type === "dunk" && scheduled.star === event.a && tapeTime - scheduled.moment < .5) {
      scheduled.before += tapeTime - scheduled.moment;
      scheduled.at += tapeTime - scheduled.moment;
      scheduled.moment = tapeTime;
    }
    if (event.type === "score" && !scheduled && this.kept && tapeTime - this.kept.moment < highlightLifetime && tapeTime - this.last > replayCooldown(this.kept.size)) {
      this.next = {
        ...this.kept,
        at: tapeTime + retainedDelay
      };
      return;
    }
    const description = highlightFor(event, state);
    if (!description) {
      return;
    }
    const {
      wait: waitSeconds,
      ...clip
    } = description;
    const candidate = {
      ...clip,
      moment: tapeTime + (event.type === "ankles" ? stumbleOffset : 0),
      at: tapeTime + waitSeconds
    };
    if (waitSeconds) {
      if (tapeTime - this.last > replayCooldown(candidate.size) && (!scheduled || candidate.size >= scheduled.size)) {
        this.next = scheduled && scheduled.star === candidate.star && tapeTime - scheduled.moment < .5 ? {
          ...candidate,
          before: Math.max(candidate.before, scheduled.before),
          other: candidate.other < 0 ? scheduled.other : candidate.other
        } : candidate;
      }
    } else {
      if (this.kept && this.kept.size > candidate.size && tapeTime - this.kept.moment < highlightLifetime) {
        return;
      }
      this.kept = candidate;
      this.aside.clear();
    }
  }
  won() {
    const latestScore = this.tape.find(["score"]);
    const latestFinishOrRelease = this.tape.find(["dunk", "oop", "release"]);
    if (!latestScore) {
      return null;
    }
    const leadSeconds = latestFinishOrRelease?.e.type === "dunk" ? dunks[latestFinishOrRelease.e.k]?.contact ?? 0 : latestFinishOrRelease?.e.type === "oop" ? alleyOops[latestFinishOrRelease.e.k]?.contact ?? 0 : latestFinishOrRelease ? latestScore.t - latestFinishOrRelease.t : 0;
    const dunk = latestFinishOrRelease?.e.type === "dunk" ? dunks[latestFinishOrRelease.e.k] : undefined;
    const tailSeconds = dunk && dunk.tier >= 4 ? finishTail(dunk) : 1.2;
    return {
      what: "win",
      moment: latestScore.t,
      before: Math.max(1.35, leadSeconds + .65),
      after: tailSeconds,
      at: this.tape.now + tailSeconds + .05,
      star: latestScore.e.a,
      other: -1,
      size: 6
    };
  }
  get soon() {
    return this.next ?? this.kept;
  }
  tapeOf(story) {
    if (this.tape.start <= story.moment - story.before + replayStep || story.what === "win") {
      return this.tape;
    }
    return this.aside;
  }
  start() {
    const scheduled = this.next;
    if (!scheduled || this.tape.now < scheduled.at) {
      return null;
    }
    const sourceTape = this.tapeOf(scheduled);
    this.next = this.kept = null;
    this.last = this.tape.now;
    if (sourceTape.now >= Math.min(this.tape.now, scheduled.moment + scheduled.after) - .2) {
      return {
        story: scheduled,
        tape: sourceTape
      };
    }
    return null;
  }
  clear() {
    this.tape.clear();
    this.aside.clear();
    this.next = this.kept = null;
    this.last = -1 / 0;
  }
}

export { HighlightDirector, replayPace }
