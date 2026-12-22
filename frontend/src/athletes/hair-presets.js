// Styling gradients, motion parameters and projection onto the scalp. See issues 077.

import { smoothBodyStep } from './fields.js'
import { addScaledPoint, normalizePoint } from './vectors.js'

const hairHalfTurn = Math.PI;
const hairFullTurn = hairHalfTurn * 2;
// Supply strand stiffness, drag and radius to the hair builder’s chain method, which scales the radius to head size before calling add.
const hairChainPresets = {
  locs: {
    stiff: 105,
    drag: 7,
    air: 1.2,
    limit: .7,
    radius: 1.9
  },
  braids: {
    stiff: 90,
    drag: 5.6,
    air: 1.1,
    limit: .8,
    radius: 2
  },
  cornrows: {
    stiff: 150,
    drag: 10,
    air: 1.2,
    limit: .75,
    radius: .7
  },
  tail: {
    stiff: 120,
    drag: 7.5,
    air: 1.4,
    limit: .85,
    radius: 1.6
  },
  high: {
    stiff: 95,
    drag: 5.6,
    air: 1.3,
    limit: .9,
    radius: 1.6
  },
  curls: {
    stiff: 170,
    drag: 8,
    air: 1.5,
    radius: 1.8
  },
  mullet: {
    stiff: 150,
    drag: 12,
    air: 1.4,
    limit: .65,
    radius: 1.1
  },
  shag: {
    stiff: 220,
    drag: 14,
    air: 1.5,
    limit: .6,
    radius: 1.1
  },
  mane: {
    stiff: 105,
    drag: 7.5,
    air: 1.5,
    radius: 1.2
  }
};
// Supply stiffness, damping and maximum displacement in metres to the hair builder’s bounce method, which registers a single mass under the head.
const hairMassPresets = {
  afro: {
    stiff: 430,
    damp: 8,
    most: .04
  },
  curls: {
    stiff: 560,
    damp: 9,
    most: .022
  },
  puff: {
    stiff: 380,
    damp: 7.5,
    most: .042
  },
  twists: {
    stiff: 480,
    damp: 8,
    most: .026
  },
  knot: {
    stiff: 640,
    damp: 10,
    most: .017
  },
  crest: {
    stiff: 520,
    damp: 8,
    most: .032
  },
  spikes: {
    stiff: 700,
    damp: 10,
    most: .02
  },
  spray: {
    stiff: 260,
    damp: 6.5,
    most: .05
  },
  sweep: {
    stiff: 330,
    damp: 8,
    most: .03
  }
};
const makeTipGradient = (first, second = 1) => value => smoothBodyStep(first, second, value);
function nearestHairPointIndex(first, second) {
  let result = 0;
  let result2 = 1e9;
  for (const [item, item2] of first.entries()) {
    const value = (item2[0] - second[0]) ** 2 + (item2[1] - second[1]) ** 2 + (item2[2] - second[2]) ** 2;
    if (value < result2) {
      result2 = value;
      result = item;
    }
  }
  return result;
}
function projectOntoScalp(x, y, z) {
  for (let index = 0; index < 5; index++) {
    const value = x.cran(...y);
    const value2 = .25;
    const items = [x.cran(y[0] + value2, y[1], y[2]) - value, x.cran(y[0], y[1] + value2, y[2]) - value, x.cran(y[0], y[1], y[2] + value2) - value];
    y = addScaledPoint(y, normalizePoint(items), z - value);
  }
  return y;
}

export { hairChainPresets, hairFullTurn, hairHalfTurn, hairMassPresets, makeTipGradient, nearestHairPointIndex, projectOntoScalp }
