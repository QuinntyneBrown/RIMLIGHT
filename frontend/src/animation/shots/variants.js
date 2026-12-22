// Takeoff, finish and release pose recipes. See issues 068.

import { motionClamp } from '../../motion/decoder.js'
import { offsetChannels } from '../poses.js'

const hoopVelocity = context => {
  const magnitude = Math.sqrt(Math.max(0, 1 - context.hoopSide * context.hoopSide));
  return [context.fwd * magnitude + context.lat * context.hoopSide, context.lat * magnitude - context.fwd * context.hoopSide];
};
const catchAndShoot = context => context.caught < .6 && context.held > .4;
const stillOrigin = [0, -1, 0, 0, 0];
const standardLoad = style => style.load === "knee" ? "belly" : style.load;
const relaxedLegs = new Set(["quiet", "dangle", "wide"]);
const setShot = style => style.feet === "hop" ? hopShot(style) : style.feet === "still" ? {
  ...style,
  hands: "own",
  from: stillOrigin,
  deep: [0, -3, 0, 0, 0]
} : {
  ...style,
  hands: "own",
  from: [2.5, -2, 2, -5, 2],
  deep: [-1, -3, 0, 0, -1.5]
};
const hopShot = style => ({
  ...style,
  hands: "long",
  load: style.load === "shoulder" ? "shoulder" : "chest",
  legs: relaxedLegs.has(style.legs) ? "hang" : style.legs,
  kick: relaxedLegs.has(style.legs) ? .9 : style.kick,
  low: Math.min(style.low, 13),
  dip: .11,
  from: [0, -8, 7, -6, 0],
  deep: [0, -3, 2, 0, 0]
});
const quickShot = style => ({
  ...style,
  hands: "drop",
  load: style.load === "shoulder" ? "shoulder" : "chest",
  dip: .08,
  low: motionClamp(style.low * .6, 5.5, 7.5),
  top: Math.min(style.top, .3),
  way: "flow",
  lean: style.lean - 5,
  arch: style.arch * .5,
  legs: relaxedLegs.has(style.legs) ? "sway" : "quiet",
  kick: relaxedLegs.has(style.legs) ? .7 : 1,
  down: "reel",
  from: [0, 0, -3, 0, 0],
  deep: [0, -2, -2, 0, 0]
});
const stepShot = (style, side) => ({
  ...style,
  hands: side > 0 ? "wing" : "long",
  load: standardLoad(style),
  low: style.low + 1,
  lean: style.lean + 3,
  turn: style.turn + 0,
  legs: "through",
  kick: side > 0 ? 1 : -1,
  down: side > 0 ? "walk" : "pace",
  from: [3 * side, -10, 11, -32 * side, 6 * side],
  deep: [-1.5 * side, -3, 6, -4 * side, -3 * side]
});
const swayShot = style => ({
  ...style,
  hands: "own",
  load: style.load === "pocket" || style.load === "hip" || style.load === "belly" ? "pocket" : standardLoad(style),
  lean: style.lean - 7,
  turn: Math.min(44, style.turn * .6 + 30),
  roll: style.roll * .5 + 4,
  legs: "sway",
  kick: 1.05,
  down: "sway",
  from: [-1, -5, 6, -18, 2],
  deep: [0, -4, 5, 16, 0]
});
const floatShot = style => ({
  ...style,
  hands: "long",
  low: style.low * 1.1 + 1.5,
  lean: style.lean - 1,
  arch: style.arch + 9,
  legs: "bow",
  kick: 1,
  down: "sink",
  head: offsetChannels(style.head, -4),
  from: [2, -3, 4, -6, 2],
  deep: [-1, -4, 2, 0, -1]
});
const slantShot = (style, side) => ({
  ...style,
  hands: side > 0 ? "wing" : "guard",
  load: standardLoad(style),
  roll: style.roll * .4 + 14 * side,
  turn: style.turn + (side > 0 ? -2 : 12),
  lean: style.lean - 3,
  legs: side > 0 ? "sweepR" : "sweepL",
  kick: relaxedLegs.has(style.legs) ? 1.4 : 1.05,
  down: side > 0 ? "left" : "right",
  from: [-5 * side, -2, 3, 8 * side, -8 * side],
  deep: [4.5 * side, -3, 3, 3 * side, -4 * side]
});
const prayerShot = (style, side) => ({
  ...setShot({
    ...style,
    feet: style.feet === "still" ? "still" : "two"
  }),
  hands: "steer",
  help: side,
  legs: side > 0 ? "helpR" : "helpL",
  kick: relaxedLegs.has(style.legs) ? 1.3 : 1,
  down: side > 0 ? "perchL" : "perchR",
  keep: Math.min(style.keep, 4)
});
const lateralShot = (style, side) => ({
  ...style,
  hands: side > 0 ? "wing" : "guard",
  load: standardLoad(style),
  low: style.low + 3,
  lean: style.lean - 3,
  turn: style.turn + (side > 0 ? -3 : 15),
  roll: style.roll * .5 + 11 * side,
  legs: side > 0 ? "sweepR" : "sweepL",
  kick: 1.1,
  down: side > 0 ? "left" : "right",
  from: [-6 * side, -2, 5, 14 * side, -11 * side],
  deep: [4 * side, -3, 3, 5 * side, -7 * side]
});
const skidShot = (style, side) => ({
  ...style,
  hands: "own",
  load: standardLoad(style),
  low: Math.min(13.5, style.low + 2),
  dip: .112,
  lean: style.lean - 4,
  turn: style.turn + 5 - 5 * side,
  roll: style.roll * .5 + 9 * side,
  arch: style.arch + 3,
  legs: "bow",
  kick: .85,
  down: side > 0 ? "perchL" : "perchR",
  from: [-7 * side, -5, 5, 16 * side, -12 * side],
  deep: [4 * side, -3, 3, 8 * side, -8 * side]
});
const runningShot = (style, side) => ({
  ...style,
  hands: side > 0 ? "own" : "long",
  load: standardLoad(style),
  low: style.low + 4,
  lean: style.lean + 2,
  arch: style.arch + 4,
  legs: side > 0 ? "through" : "bow",
  kick: side > 0 ? .9 : .8,
  down: side > 0 ? "walk" : "pace",
  from: [3 * side, -10, -9, -14 * side, 4 * side],
  deep: [-1 * side, -6, -2, 4 * side, -3 * side]
});
const highRunner = style => ({
  ...style,
  hands: "wing",
  load: standardLoad(style),
  low: Math.min(14, style.low + 4),
  dip: .115,
  lean: style.lean - 2,
  arch: style.arch + 2,
  legs: relaxedLegs.has(style.legs) ? "hang" : style.legs,
  down: "toes",
  from: [0, -13, -15, 8, 0],
  deep: [0, -7, -3, 4, 0]
});
const backShot = style => ({
  ...style,
  hands: "own",
  load: standardLoad(style),
  low: style.low + 1,
  lean: style.lean - 11,
  arch: style.arch * .6,
  legs: "vee",
  kick: .6,
  down: "reel",
  from: [-1, 7, -9, 8, -3],
  deep: [0, 2, -5, 2, 0]
});
const overShot = style => ({
  ...style,
  hands: "guard",
  load: standardLoad(style),
  low: style.low + 1,
  lean: style.lean - 10,
  roll: style.roll * .5 + 6,
  arch: style.arch + 3,
  set: style.set === "brow" || style.set === "chin" ? "high" : style.set,
  let: style.let === "low" || style.let === "straight" ? "back" : style.let,
  legs: "knee",
  kick: 1,
  down: "back",
  head: [-5, 0, 13],
  from: [0, 1, -2, -8, 3],
  deep: [1.5, -4, -2, 6, 4]
});
const deepShot = style => ({
  ...hopShot(style),
  low: Math.min(15, style.low * 1.25 + 3),
  load: style.load === "chest" ? "pocket" : standardLoad(style),
  lean: style.lean + 5,
  arch: style.arch + 7,
  legs: "kick",
  kick: 1.05,
  down: "toes",
  keep: Math.min(style.keep, 4)
});
const spentShot = style => ({
  ...setShot({
    ...style,
    feet: "two"
  }),
  hands: "own",
  low: style.low * .7 + 3,
  top: .37,
  lean: style.lean + 4,
  arch: 1,
  legs: "dangle",
  kick: .7,
  follow: "short",
  down: "spent",
  head: [5, 0, 4],
  keep: 5
});
const blazeShot = (style, side) => ({
  ...hopShot(style),
  load: standardLoad(style),
  low: Math.min(14, style.low * 1.1 + 1),
  arch: style.arch + 6,
  lean: style.lean - 3,
  kick: style.kick * 1.25,
  off: 64 * side,
  down: side > 0 ? "turn" : "back",
  keep: Math.min(style.keep, 3)
});

export { backShot, blazeShot, catchAndShoot, deepShot, floatShot, highRunner, hoopVelocity, hopShot, lateralShot, overShot, prayerShot, quickShot, runningShot, setShot, skidShot, slantShot, spentShot, standardLoad, stepShot, swayShot }
