// Action focus and tracking. See issues 089.

import { dunks } from '../catalog/moves.js'
import { athleteActions, athleteCount, teamOf } from '../catalog/rules.js'
import { hashText } from '../match/math.js'
import { Color } from 'three'

// Rank events for athlete reactions using dunk tier, block strength and score value, with posters and wins weighted at one.
function eventSalience(event) {
  switch (event.type) {
    case "poster":
    case "win":
      return 1;
    case "oop":
    case "ankles":
      return .9;
    case "dunk":
      return .4 + .12 * (dunks[event.k]?.tier ?? 1);
    case "lightsOut":
      return .8;
    case "block":
      return .6 + .3 * event.v;
    case "dunkMiss":
    case "knocked":
      return .5;
    case "score":
      if (event.v >= 2) {
        return .55;
      }
      return .3;
    case "steal":
    case "intercept":
    case "stumble":
      return .35;
    default:
      return 0;
  }
}
const reactionSeconds = 5;
// Compare incoming events against a priority that decays over 2.5 seconds and share the selected action with athlete animation for up to five seconds.
class FocusTracker {
  b = {
    kind: "score",
    by: -1,
    on: -1,
    mine: false,
    big: 0,
    age: reactionSeconds,
    x: 0,
    z: 0,
    n: 0,
    from: -1,
    who: Array.from({
      length: athleteCount
    }, () => ({
      x: 0,
      z: 0,
      yaw: 0,
      vx: 0,
      vz: 0,
      tall: 1.9,
      free: 1e9,
      near: -1,
      pal: -1,
      met: -1e9,
      how: 0
    }))
  };
  at = -1e9;
  last = -1;
  note(event, time) {
    const weight = eventSalience(event);
    const elapsedSeconds = time - this.at;
    const reaction = this.b;
    const {
      type: eventType
    } = event;
    if (eventType === "score") {
      this.last = event.a;
      if (event.a === reaction.by) {
        reaction.from = event.b;
      }
    }
    const actorId = eventType === "win" ? this.last : event.a;
    if (!weight || actorId < 0 || elapsedSeconds >= 0 && weight < reaction.big * (1 - elapsedSeconds / 2.5)) {
      return;
    }
    const victimFirst = eventType === "ankles" || eventType === "knocked" || eventType === "stumble";
    const isScoreOrOop = eventType === "score" || eventType === "oop";
    if (!(victimFirst && event.b < 0)) {
      this.at = time;
      reaction.n++;
      reaction.kind = eventType;
      reaction.big = weight;
      reaction.x = event.x;
      reaction.z = event.z;
      reaction.by = victimFirst ? event.b : actorId;
      reaction.on = victimFirst ? event.a : isScoreOrOop ? -1 : event.b;
      if (eventType !== "win") {
        reaction.from = isScoreOrOop ? event.b : -1;
      }
    }
  }
  tell(context, athleteId, time) {
    const ageSeconds = time - this.at;
    const reaction = this.b;
    reaction.who[athleteId].near = context.mate ? context.mate.id : -1;
    if (ageSeconds < 0 || ageSeconds > reactionSeconds) {
      context.buzz = undefined;
      return;
    }
    reaction.age = ageSeconds;
    reaction.mine = teamOf(reaction.by) === teamOf(athleteId);
    context.buzz = reaction;
  }
}
function copyOpponent(opponent, athlete, distance, hasBall) {
  opponent.id = athlete.id;
  opponent.x = athlete.x;
  opponent.z = athlete.z;
  opponent.dist = distance;
  opponent.vx = athlete.vx;
  opponent.vz = athlete.vz;
  opponent.act = athlete.act;
  opponent.actT = athlete.actT;
  opponent.actDur = athlete.actDur;
  opponent.actVar = athlete.actVar;
  opponent.actDir = athlete.actDir;
  opponent.ball = hasBall;
  opponent.hand = athlete.hand;
}
const createOpponent = () => ({
  id: -1,
  x: 0,
  z: 0,
  dist: 1 / 0,
  vx: 0,
  vz: 0,
  act: athleteActions.None,
  actT: 0,
  actDur: 0,
  actVar: 0,
  actDir: 0,
  ball: false,
  hand: -1
});
const createNeighbor = () => ({
  id: -1,
  dist: 1 / 0,
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vz: 0,
  yaw: 0
});
const createProximity = () => ({
  near: [createNeighbor(), createNeighbor()],
  bodies: [null, null, null, null, null, null]
});
const proximityRadius = 1.9;
function updateProximity(proximity, athletes, athleteId) {
  const point = athletes[athleteId];
  let result = -1;
  let result2 = -1;
  let proximityRadius2 = proximityRadius;
  let proximityRadius3 = proximityRadius;
  for (let index = 0; index < athletes.length; index++) {
    const value = index === athleteId ? proximityRadius : Math.hypot(athletes[index].x - point.x, athletes[index].z - point.z);
    if (value < proximityRadius2) {
      result2 = result;
      proximityRadius3 = proximityRadius2;
      result = index;
      proximityRadius2 = value;
    } else {
      if (value < proximityRadius3) {
        result2 = index;
        proximityRadius3 = value;
      }
    }
  }
  for (let index2 = 0; index2 < 2; index2++) {
    const athlete = proximity.near[index2];
    const value2 = index2 ? result2 : result;
    athlete.id = value2;
    athlete.dist = index2 ? proximityRadius3 : proximityRadius2;
    if (value2 < 0) {
      continue;
    }
    const athlete2 = athletes[value2];
    athlete.x = athlete2.x;
    athlete.y = athlete2.y;
    athlete.z = athlete2.z;
    athlete.vx = athlete2.vx;
    athlete.vz = athlete2.vz;
    athlete.yaw = athlete2.yaw;
  }
}
// Advance the unsigned 32-bit state once per next() call and derive a labeled child stream with fork() without advancing the parent.
class SeededRandom {
  s;
  constructor(seed = 1) {
    this.s = typeof seed == "string" ? hashText(seed) : seed >>> 0;
  }
  next() {
    this.s = this.s + 1831565813 >>> 0;
    let mixedBits = this.s;
    mixedBits = Math.imul(mixedBits ^ mixedBits >>> 15, mixedBits | 1);
    mixedBits ^= mixedBits + Math.imul(mixedBits ^ mixedBits >>> 7, mixedBits | 61);
    return ((mixedBits ^ mixedBits >>> 14) >>> 0) / 4294967296;
  }
  range(min, max) {
    return min + (max - min) * this.next();
  }
  int(exclusiveLimit) {
    return Math.floor(this.next() * exclusiveLimit);
  }
  chance(probability) {
    return this.next() < probability;
  }
  sign() {
    if (this.next() < .5) {
      return -1;
    }
    return 1;
  }
  pick(items) {
    return items[this.int(items.length)];
  }
  gauss() {
    return Math.max(-3, Math.min(3, (this.next() + this.next() + this.next() + this.next() + this.next() + this.next() - 3) * 1.4142));
  }
  shuffle(items) {
    for (let index16 = items.length - 1; index16 > 0; index16--) {
      const value4 = this.int(index16 + 1);
      [items[index16], items[value4]] = [items[value4], items[index16]];
    }
    return items;
  }
  fork(label) {
    return new SeededRandom((hashText(label) ^ this.s) >>> 0);
  }
}
const newColor = color => new Color(color);
const blendColors = (from, to, weight) => {
  const color = newColor(from);
  const color2 = newColor(to);
  const apply = (first, second) => Math.pow(Math.sqrt(Math.max(first, 0)) * (1 - weight) + Math.sqrt(Math.max(second, 0)) * weight, 2);
  return new Color(apply(color.r, color2.r), apply(color.g, color2.g), apply(color.b, color2.b));
};
const scaleColor = (color, scale) => newColor(color).multiplyScalar(scale);

export { FocusTracker, SeededRandom, blendColors, copyOpponent, createOpponent, createProximity, newColor, scaleColor, updateProximity }
