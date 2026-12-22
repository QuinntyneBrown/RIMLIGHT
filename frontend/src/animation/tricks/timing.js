// Takeoff, finish and release pose recipes. See issues 068.

import { tricks } from '../../catalog/moves.js'

const trickDefinitions = Object.fromEntries(tricks.map(record => [record.id, record]));
const trickTimings = {
  cross: [.42, .096, .16],
  legs: [.46, .114, .19],
  back: [.48, .126, .21],
  hesi: [.4, .165, .365],
  inout: [.4, .155, .355],
  stepback: [.5, .17, .37],
  spin: [.62, .204, .34],
  double: [.66, .28, .48],
  keyhole: [.72, .23, .43],
  orbit: [.64, .22, .42],
  snatch: [.62, .132, .22],
  leash: [.72, .264, .44],
  rainbow: [.96, .32, .52],
  halo: [.84, .336, .56],
  roulette: [.88, .36, .6],
  pendulum: [.92, .33, .53],
  shoulders: [.86, .36, .6]
};
const trickExchangeTimes = id => {
  const definition = trickDefinitions[id];
  const value = definition.swap ? definition.swapAt * .6 : (definition.evade[0] + definition.breakAt) * .5 + .04;
  return [value, definition.swap ? definition.swapAt : value + .2];
};
const trickWarpCache = new Map();
function trickTimeMap(id) {
  let cached = trickWarpCache.get(id);
  if (!cached) {
    const [trickTiming, trickTiming2, trickTiming3] = trickTimings[id];
    const [value, value2] = trickExchangeTimes(id);
    const dur = trickDefinitions[id].dur;
    const apply = value3 => value3 <= trickTiming2 ? value3 * value / trickTiming2 : value3 <= trickTiming3 ? value + (value3 - trickTiming2) * (value2 - value) / (trickTiming3 - trickTiming2) : Math.abs(value3 - trickTiming) < 1e-6 ? dur : value2 + value3 - trickTiming3;
    const was = value3 => value3 <= value ? value3 * trickTiming2 / value : value3 <= value2 ? trickTiming2 + (value3 - value) * (trickTiming3 - trickTiming2) / (value2 - value) : trickTiming3 + (value3 - value2) * (trickTiming - trickTiming3) / (dur - value2);
    trickWarpCache.set(id, cached = Object.assign(apply, {
      was
    }));
  }
  return cached;
}
const remapTrickBallKeys = (id, keys) => {
  const warp = trickTimeMap(id);
  const value = trickTimings[id][0];
  const [, value2] = trickExchangeTimes(id);
  const value3 = trickTimings[id][2];
  return keys.map(item => ({
    ...item,
    t: Math.abs(item.t - value) < 1e-6 ? value2 + item.t - value3 : warp(item.t)
  }));
};

export { remapTrickBallKeys, trickDefinitions, trickExchangeTimes, trickTimeMap }
