// Takeoff, finish and release pose recipes. See issues 068.

import { emotes } from '../../catalog/moves.js'
import { createSparsePoseClip } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const emoteDurations = Object.fromEntries(emotes.map(record => [record.id, record.dur]));
const endOfEmote = 9;
const emoteBase = {
  hip: [2.6, -2, 0],
  pel: [2, -6, -4],
  sp: [0, 8, 5],
  hd: [-4, 0, 0],
  look: 1,
  L: [-4, 18, 10, 36],
  R: [6, 20, 8, 34],
  lw: [30, 6, 0],
  rw: [30, 6, 0],
  lf: [34, 6],
  rf: [34, 6],
  lc: [0, 0],
  rc: [0, 0]
};
const buildEmote = (id, name, keys, steps, options2 = {}) => {
  const {
    likes = "",
    ...settings
  } = options2;
  const favorites = likes.split(" ");
  const duration = emoteDurations[id];
  const end = keys[keys.length - 1].t;
  return {
    clip: {
      ...createSparsePoseClip(name, end, keys, {
        base: emoteBase
      }),
      dur: duration
    },
    steps,
    planted: true,
    tail: Math.max(0, end - duration),
    face: "smug",
    vary: {
      pose: .8,
      feet: .6
    },
    rise: 7,
    suits: (first, second) => favorites.includes(second.def.id) ? 2 : 1,
    ...settings
  };
};
const emoteStep = [createScriptedStep("L", 0, .2, 7.5, 4, 14, 4), createScriptedStep("R", .12, .34, -7.5, -3, -20, 4)];
const emoteWideStep = [createScriptedStep("L", 0, .2, 17, 1, 28, 5), createScriptedStep("R", .06, .26, -17, -1, -28, 5)];
const timedEmoteStep = time => [createScriptedStep("L", time, time + .2, 8, 3, 16, 4), createScriptedStep("R", time + .14, time + .36, -8, -3, -20, 4)];
const lipTouch = {
  on: "head",
  at: [[-1.2, .2, 11.6]],
  n: [-.35, -.2, .9],
  f: [.12, .98, .1],
  e: [-.75, -.75, .2]
};
const noseTouch = {
  on: "head",
  at: [[-1.6, 2.4, 12]],
  n: [-.45, -.3, .85],
  f: [.3, .9, -.1],
  e: [-.85, -.55, .2]
};
const phoneTouch = {
  on: "head",
  at: [[-9, 4.6, 7]],
  n: [-1, .1, .35],
  f: [.15, .85, -.45],
  e: [-.8, -.6, .25]
};
const eyeTouch = {
  on: "head",
  at: [[-3.6, 4.6, 13]],
  n: [-.3, .2, .9],
  f: [.75, .6, -.3],
  e: [-.9, -.4, .2]
};
const foldedLeftTouch = {
  on: "chest",
  at: [[-8.5, 1.5, 12]],
  n: [-.3, .1, 1],
  f: [-1, .15, -.3]
};
const foldedRightTouch = {
  on: "chest",
  at: [[8.5, 5, 14]],
  n: [.3, .2, 1],
  f: [1, .2, -.35]
};

export { buildEmote, emoteBase, emoteDurations, emoteStep, emoteWideStep, endOfEmote, eyeTouch, foldedLeftTouch, foldedRightTouch, lipTouch, noseTouch, phoneTouch, timedEmoteStep }
