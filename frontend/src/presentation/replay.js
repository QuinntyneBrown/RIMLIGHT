// Replay buffers, candidate choice and event filtering. See issues 094.

import { copyState } from '../match/state.js'
import { interpolateState } from '../online/client/interpolate.js'
import { lerp, saturate, smoothstep } from '../match/math.js'
import { alleyOops, dunks } from '../catalog/moves.js'
import { ballModes, matchPhases } from '../catalog/rules.js'

const replayStep = 1 / 60;
const replayCapacity = 300;
const savedCapacity = 180;
class ReplayTape {
  constructor(frames = replayCapacity) {
    this.frames = frames;
    this.at = new Float64Array(frames);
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
    const value4 = this.count ? this.last : from - replayStep;
    const value5 = source.start > value4 ? 0 : source.index(value4) + 1;
    const value6 = (source.first + value5) % source.frames;
    if (!(value5 >= source.count || source.at[value6] > to)) {
      for (const event of source.events) {
        if (event.t > value4 && event.t <= source.at[value6]) {
          this.events.push(event);
        }
      }
      this.put(source.at[value6], source.states[value6]);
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
    let result2 = 0;
    let result3 = this.count - 1;
    for (; result2 < result3;) {
      const value4 = result2 + result3 + 1 >> 1;
      if (this.at[(this.first + value4) % this.frames] <= time) {
        result2 = value4;
      } else {
        result3 = value4 - 1;
      }
    }
    return result2;
  }
  sample(time, target) {
    if (!this.count) {
      return;
    }
    const value4 = this.index(time);
    const value5 = (this.first + value4) % this.frames;
    const value6 = (this.first + Math.min(value4 + 1, this.count - 1)) % this.frames;
    const value7 = this.at[value6] - this.at[value5];
    interpolateState(this.states[value5], this.states[value6], value7 > 0 ? saturate((time - this.at[value5]) / value7) : 0, target);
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
const replayPace = secondsFromMoment => secondsFromMoment < 0 ? lerp(1.15, .22, smoothstep(-.28, -.03, secondsFromMoment)) : lerp(.22, .85, smoothstep(.1, .42, secondsFromMoment));
const cooldowns = [100, 60, 20];
const replayCooldown = size => cooldowns[size >= 5 ? 2 : size >= 4 ? 1 : 0];
const highlightLifetime = 25;
const minimumHighlightSize = .6;
const stumbleOffset = .22;
const retainedDelay = .85;
const finishTail = finish => Math.max(1.2, finish.dur - finish.contact + .62);
function highlightFor(event, state) {
  const options2 = {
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
            ...options2,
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
          ...options2,
          before: (alleyOops[event.k]?.contact ?? .9) + .48,
          after: 1.12,
          wait: 1.25,
          size: 3.5
        };
      }
      return null;
    case "poster":
      if (state.lightsTeam >= 0 && (state.athletes[event.a].big ?? 0) < .5) {
        return null;
      }
      return {
        what: "poster",
        ...options2,
        before: 1.05,
        after: 1.05,
        wait: 1.25,
        size: 3
      };
    case "ankles":
      if (event.v >= minimumHighlightSize && event.a >= 0) {
        return {
          what: "ankles",
          ...options2,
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
          ...options2,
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
    const kept = this.kept;
    if (kept) {
      this.aside.take(this.tape, kept.moment - kept.before, kept.moment + kept.after);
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
      now
    } = this.tape;
    const collection = this.next;
    if (event.type === "win") {
      this.next = this.won();
      return;
    }
    if (collection?.what === "win" || !eligible) {
      return;
    }
    if (collection && event.type === "dunk" && collection.star === event.a && now - collection.moment < .5) {
      collection.before += now - collection.moment;
      collection.at += now - collection.moment;
      collection.moment = now;
    }
    if (event.type === "score" && !collection && this.kept && now - this.kept.moment < highlightLifetime && now - this.last > replayCooldown(this.kept.size)) {
      this.next = {
        ...this.kept,
        at: now + retainedDelay
      };
      return;
    }
    const value4 = highlightFor(event, state);
    if (!value4) {
      return;
    }
    const {
      wait,
      ...value42
    } = value4;
    const kept = {
      ...value42,
      moment: now + (event.type === "ankles" ? stumbleOffset : 0),
      at: now + wait
    };
    if (wait) {
      if (now - this.last > replayCooldown(kept.size) && (!collection || kept.size >= collection.size)) {
        this.next = collection && collection.star === kept.star && now - collection.moment < .5 ? {
          ...kept,
          before: Math.max(kept.before, collection.before),
          other: kept.other < 0 ? collection.other : kept.other
        } : kept;
      }
    } else {
      if (this.kept && this.kept.size > kept.size && now - this.kept.moment < highlightLifetime) {
        return;
      }
      this.kept = kept;
      this.aside.clear();
    }
  }
  won() {
    const value4 = this.tape.find(["score"]);
    const value5 = this.tape.find(["dunk", "oop", "release"]);
    if (!value4) {
      return null;
    }
    const value6 = value5?.e.type === "dunk" ? dunks[value5.e.k]?.contact ?? 0 : value5?.e.type === "oop" ? alleyOops[value5.e.k]?.contact ?? 0 : value5 ? value4.t - value5.t : 0;
    const value7 = value5?.e.type === "dunk" ? dunks[value5.e.k] : undefined;
    const after = value7 && value7.tier >= 4 ? finishTail(value7) : 1.2;
    return {
      what: "win",
      moment: value4.t,
      before: Math.max(1.35, value6 + .65),
      after,
      at: this.tape.now + after + .05,
      star: value4.e.a,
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
    const story = this.next;
    if (!story || this.tape.now < story.at) {
      return null;
    }
    const tape = this.tapeOf(story);
    this.next = this.kept = null;
    this.last = this.tape.now;
    if (tape.now >= Math.min(this.tape.now, story.moment + story.after) - .2) {
      return {
        story,
        tape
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
