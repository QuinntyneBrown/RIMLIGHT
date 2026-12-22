// Takeoff, finish and release pose recipes. See issues 068.

import { arcLob, bloomLob, haloPass, serveLob, signPass, trickBehindBackPass, trickElbowPass, trickNoLookPass } from './trick.js'
import { addPassFootwork } from './recordings.js'
import { recordedPasses } from './recorded.js'
import { fadePass, flickPass, hopPass, pushPass, slingPass, snapPass } from './chest.js'
import { bangPass, drillPass, skipPass, stoopPass, wrapPass } from './bounce.js'
import { boltPass, bucketPass, crestPass, crownPass, giftPass, glidePass, platePass, scoopPass } from './high-low.js'
import { passes } from '../../catalog/moves.js'

const bothDirections = (...moves) => [moves, moves];
const weightPasses = (weight, ...moves) => moves.map(item => ({
  ...item,
  suits: (first, second) => weight * (item.suits ? item.suits(first, second) : 1)
}));
const spotlightPass = move => ({
  ...move,
  suits: (first, second) => (move.suits?.(first, second) ?? 1) * (1 + first.fire + 3 * first.lights)
});
const trickPasses = right => {
  const flip = !right;
  const back = trickBehindBackPass(right, false);
  const low = trickBehindBackPass(right, true);
  const sign = signPass(right);
  const noLook = trickNoLookPass(right);
  const halo2 = haloPass(right);
  const elbow = trickElbowPass(right, false);
  const deep = trickElbowPass(right, true);
  const apply = (x, y, z, w) => [addPassFootwork(x, y, z, w), addPassFootwork(x, y, z, {
    ...w,
    run: true
  })];
  return {
    back: [...apply(back, "h_wrap", [20.32, 20.62, 21.3], {
      flip,
      turn: .5,
      often: 3
    }), ...apply(low, "h_flow", [7.36, 7.62, 8.35], {
      flip: !flip,
      often: 3
    }), ...apply(sign, "give_two", [.02, .22, .64], {
      flip,
      often: 3,
      trunk: .6
    }).map(spotlightPass), ...apply(back, "give_step", [4.62, 4.9, 5.75], {
      flip,
      often: 2.5,
      trunk: .5
    })],
    nolook: [...apply(noLook, "give_two", [.02, .21, .64], {
      flip,
      often: 3,
      turn: .6
    }), ...apply(noLook, "get_walk", [1.8, 2.08, 2.94], {
      flip,
      often: 3,
      turn: .6,
      trunk: .5
    }), ...apply(halo2, "free", [4.1, 4.43, 5.25], {
      flip,
      often: 3,
      trunk: .6
    }).map(spotlightPass)],
    elbow: [...apply(elbow, "h_draw", [14.1, 14.42, 15], {
      flip: !flip,
      often: 3,
      turn: .4,
      trunk: .6
    }), ...apply(deep, "h_wrap", [20.3, 20.68, 21.3], {
      flip,
      often: 3,
      turn: .4,
      trunk: .5
    })]
  };
};
const rightTricks = trickPasses(true);
const leftTricks = trickPasses(false);
const motionPasses = recordedPasses();
const passesById = {
  chest: bothDirections(...weightPasses(.12, snapPass, pushPass, slingPass, hopPass, flickPass), ...weightPasses(.3, fadePass), ...motionPasses.chest),
  bounce: bothDirections(...weightPasses(.12, drillPass), ...weightPasses(.5, wrapPass), ...weightPasses(.15, skipPass, stoopPass, bangPass), ...motionPasses.bounce),
  over: bothDirections(...weightPasses(.15, crownPass, boltPass, crestPass), ...motionPasses.over),
  shovel: bothDirections(...weightPasses(.2, scoopPass, bucketPass, platePass, glidePass, giftPass), ...motionPasses.shovel),
  lob: bothDirections(...weightPasses(.12, serveLob, arcLob), ...weightPasses(.4, bloomLob), ...motionPasses.lob),
  back: [[...weightPasses(.4, trickBehindBackPass(true, false), trickBehindBackPass(true, true), signPass(true)), ...rightTricks.back], [...weightPasses(.4, trickBehindBackPass(false, false), trickBehindBackPass(false, true), signPass(false)), ...leftTricks.back]],
  nolook: [[...weightPasses(.4, trickNoLookPass(true), haloPass(true)), ...rightTricks.nolook], [...weightPasses(.4, trickNoLookPass(false), haloPass(false)), ...leftTricks.nolook]],
  elbow: [[...weightPasses(.4, trickElbowPass(true, false), trickElbowPass(true, true)), ...rightTricks.elbow], [...weightPasses(.4, trickElbowPass(false, false), trickElbowPass(false, true)), ...leftTricks.elbow]]
};
const buildPassPool = persona => passes.map(record => passesById[record.id]);

export { buildPassPool }
